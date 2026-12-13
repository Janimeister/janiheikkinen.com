// The timetable uses integer ticks. Only the page knows about wall time or animation frames.
export const HZ = 20;
export const END = 60 * HZ;
export const LOOPS = 10;
export const CAPACITY = 8;

// A schematic 3 × 3 network. Each edge is a single track, with passing at stops.
export const STOPS = [
  'Töölö',
  'Pasila',
  'Kallio',
  'Kamppi',
  'Asema',
  'Hakaniemi',
  'Jätkäsaari',
  'Eira',
  'Kauppatori',
];
const STARTS = [4, 1, 7, 3, 5, 0, 8, 2, 6, 4];
export const DIRECTIONS = [
  { key: 'ArrowUp', arrow: '↑', delta: -3 },
  { key: 'ArrowRight', arrow: '→', delta: 1 },
  { key: 'ArrowDown', arrow: '↓', delta: 3 },
  { key: 'ArrowLeft', arrow: '←', delta: -1 },
];

function distance(a: number, b: number) {
  return Math.abs((a % 3) - (b % 3)) + Math.abs(Math.floor(a / 3) - Math.floor(b / 3));
}

export function adjacent(a: number, b: number) {
  return Number.isInteger(b) && b >= 0 && b < STOPS.length && distance(a, b) === 1;
}

export function helsinkiDay(now: Date) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Helsinki' }).format(now);
}

export function challenge(day: string) {
  let seed = Number(day.replaceAll('-', ''));
  const random = (limit: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 2 ** 32) * limit);
  };
  // Mix nearby calendar dates before drawing the event.
  random(1);
  const event = (['concert', 'snow', 'hockey'] as const)[random(3)];
  const venue = event === 'concert' ? 1 : event === 'hockey' ? 0 : 4;
  function crowd(from: number, size: number) {
    return Array.from({ length: size }, () => (from + 1 + random(8)) % 9);
  }
  const queues = STOPS.map((_, stop) => crowd(stop, 12 + random(10)));
  // Guarantee a useful first journey in every direction.
  for (const { delta } of DIRECTIONS) queues[4].push(4 + delta);
  const rush = crowd(venue, 24);
  const total = queues.reduce((sum, queue) => sum + queue.length, rush.length);
  return { day, event, venue, queues, rush, total };
}

export type Challenge = ReturnType<typeof challenge>;
export interface Trip {
  from: number;
  to: number;
  start: number;
  end: number;
}
export type Route = Trip[];
interface Tram {
  stop: number;
  trip: Trip | null;
  riders: number[];
  next: number;
}

function journey(night: Challenge, from: number, to: number, start: number): Trip {
  const snow = night.event === 'snow' && start >= END / 2;
  return { from, to, start, end: start + (snow ? 5 : 4) * HZ };
}

function overlaps(a: Trip, b: Trip) {
  return (
    a.start < b.end &&
    b.start < a.end &&
    ((a.from === b.from && a.to === b.to) || (a.from === b.to && a.to === b.from))
  );
}

// On this equal-cost grid a hop is on a shortest path iff it reduces Manhattan distance.
// Give direct riders priority, then carry transfers in queue order.
function boarding(queue: number[], from: number, to: number) {
  const direct = queue.filter((d) => d === to);
  const transfers = queue.filter((d) => d !== to && distance(to, d) < distance(from, d));
  return direct.concat(transfers).slice(0, CAPACITY);
}

export class Simulation {
  tick = 0;
  delivered = 0;
  queued: number | null = null;
  readonly queues: number[][];
  readonly trams: Tram[];
  readonly route: Route = [];
  private readonly reservations: Trip[];

  constructor(
    readonly night: Challenge,
    readonly history: Route[] = [],
  ) {
    this.queues = night.queues.map((q) => [...q]);
    this.reservations = history.flat();
    this.trams = STARTS.slice(0, history.length + 1).map((stop) => ({
      stop,
      trip: null,
      riders: [],
      next: 0,
    }));
    this.dispatch();
  }

  get player() {
    return this.trams[this.trams.length - 1];
  }
  get origin() {
    return this.player.trip?.to ?? this.player.stop;
  }

  // Older trams keep their exact timetable, even if they have not departed yet.
  option(to: number) {
    const from = this.origin;
    const earliest = this.player.trip?.end ?? this.tick;
    let trip = journey(this.night, from, to, earliest);
    while (true) {
      const conflict = this.reservations.find((t) => overlaps(t, trip));
      if (!conflict) break;
      trip = journey(this.night, from, to, conflict.end);
    }
    const waiting = this.queues[from].concat(this.player.riders.filter((d) => d !== from));
    const riders = boarding(waiting, from, to);
    return {
      trip,
      count: riders.length,
      direct: riders.filter((d) => d === to).length,
      wait: trip.start - earliest,
    };
  }

  choose(to: number) {
    if (!adjacent(this.origin, to) || this.option(to).trip.end > END) return;
    this.queued = to;
    this.dispatch();
  }

  private depart(tram: Tram, trip: Trip) {
    const queue = this.queues[trip.from];
    tram.riders = boarding(queue, trip.from, trip.to);
    for (const destination of tram.riders) queue.splice(queue.indexOf(destination), 1);
    tram.trip = trip;
  }

  private dispatch() {
    this.history.forEach((route, index) => {
      const tram = this.trams[index];
      const trip = route[tram.next];
      if (trip?.start === this.tick) {
        this.depart(tram, trip);
        tram.next++;
      }
    });
    if (this.queued === null || this.player.trip) return;
    const { trip } = this.option(this.queued);
    if (trip.start !== this.tick) return;
    this.route.push(trip);
    this.depart(this.player, trip);
    this.queued = null;
  }

  step() {
    if (this.tick === END) return;
    this.tick++;
    if (this.tick === END / 2) this.queues[this.night.venue].push(...this.night.rush);
    // All arrivals are available for same-tick transfers before any tram departs.
    for (const tram of this.trams) {
      if (tram.trip?.end !== this.tick) continue;
      tram.stop = tram.trip.to;
      tram.trip = null;
      for (const destination of tram.riders) {
        if (destination === tram.stop) this.delivered++;
        else this.queues[tram.stop].push(destination);
      }
      tram.riders = [];
    }
    this.dispatch();
  }

  finish() {
    while (this.tick < END) this.step();
  }
}

// Save only player inputs. Reconstruct stops, durations and reservations on load.
export function encode(routes: Route[]) {
  return routes.map((route) => route.map((t) => [t.start, t.to]));
}

export function decode(night: Challenge, input: unknown): Route[] | null {
  if (!Array.isArray(input) || input.length > LOOPS) return null;
  const routes: Route[] = [];
  for (const entries of input) {
    if (!Array.isArray(entries) || entries.length > 15) return null;
    const route: Route = [];
    let from = STARTS[routes.length];
    let available = 0;
    for (const entry of entries) {
      if (!Array.isArray(entry) || entry.length !== 2) return null;
      const [start, to] = entry;
      if (!Number.isInteger(start) || start < available || !adjacent(from, to)) return null;
      const trip = journey(night, from, to, start);
      if (trip.end > END || routes.some((r) => r.some((t) => overlaps(t, trip)))) return null;
      route.push(trip);
      from = to;
      available = trip.end;
    }
    routes.push(route);
  }
  return routes;
}
