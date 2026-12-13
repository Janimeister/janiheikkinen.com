import { describe, expect, it } from 'vitest';
import {
  adjacent,
  CAPACITY,
  challenge,
  decode,
  encode,
  END,
  helsinkiDay,
  HZ,
  LOOPS,
  Simulation,
  type Route,
} from './simulation';

const night = { ...challenge('2026-12-13'), event: 'concert' as const };
function advance(game: Simulation, seconds: number) {
  for (let i = 0; i < seconds * HZ; i++) game.step();
}

describe('SPORA', () => {
  it('changes at Helsinki midnight including summer time and repeats the same demand', () => {
    expect(helsinkiDay(new Date('2026-06-30T21:00Z'))).toBe('2026-07-01');
    expect(helsinkiDay(new Date('2026-12-31T21:59Z'))).toBe('2026-12-31');
    expect(challenge(night.day)).toEqual(challenge(night.day));
    expect(challenge('2026-12-14').queues).not.toEqual(night.queues);
  });

  it('rejects row wraps, limits seats and queues one turn while moving', () => {
    expect(adjacent(2, 3)).toBe(false);
    const game = new Simulation(night);
    game.queues[4] = [...Array(12).fill(0), 1, 8];
    game.choose(0);
    expect(game.route).toHaveLength(0);
    game.choose(1);
    expect(game.player.riders).toHaveLength(CAPACITY);
    expect(game.player.riders[0]).toBe(1);
    game.choose(0);
    game.choose(2);
    advance(game, 4);
    expect(game.delivered).toBe(1);
    expect(game.player.trip?.to).toBe(2);
    expect(game.queues[1].filter((d) => d === 0)).toHaveLength(
      night.queues[1].filter((d) => d === 0).length + 7,
    );
  });

  it('transfers to a new tram at the same tick without double counting', () => {
    const queues = night.queues.map(() => [] as number[]);
    queues[4] = [0];
    const game = new Simulation({ ...night, queues }, [
      [{ start: 0, end: 4 * HZ, from: 4, to: 1 }],
    ]);
    advance(game, 4);
    game.choose(0);
    advance(game, 4);
    expect(game.delivered).toBe(1);
    expect(game.queues.flat()).toEqual([]);
  });

  it('reserves future tracks in both directions and keeps earlier departure times', () => {
    const first = new Simulation(night);
    advance(first, 2);
    first.choose(1);
    first.choose(4);
    first.finish();
    const game = new Simulation(night, [first.route]);
    expect(game.option(4).wait).toBe(10 * HZ);
    game.choose(4);
    advance(game, 10);
    expect(game.player.trip?.start).toBe(10 * HZ);
    expect(game.trams[0].stop).toBe(4);
  });

  it('adds the rush once and slows new departures in snow', () => {
    const game = new Simulation({ ...night, event: 'snow' });
    advance(game, 30);
    expect(game.queues.flat()).toHaveLength(night.total);
    game.choose(1);
    expect(game.player.trip?.end).toBe(35 * HZ);
    advance(game, 26);
    game.choose(4);
    expect(game.player.trip).toBeNull();
    game.finish();
    expect(game.tick).toBe(END);
    expect(game.delivered + game.queues.flat().length).toBe(night.total);
  });

  it('replays ten recorded timetables with identical results and no passenger loss', () => {
    const routes: Route[] = [];
    for (let loop = 0; loop < LOOPS; loop++) {
      const game = new Simulation(night, [...routes]);
      while (game.tick < END) {
        if (!game.player.trip && game.queued === null) {
          const options = night.queues.map((_, i) => i).filter((i) => adjacent(game.origin, i));
          game.choose(options[(loop + game.route.length) % options.length]);
        }
        game.step();
      }
      routes.push(game.route);
      const restored = decode(night, JSON.parse(JSON.stringify(encode(routes))))!;
      expect(restored).toEqual(routes);
      const replay = new Simulation(night, restored);
      replay.finish();
      expect(replay.delivered).toBe(game.delivered);
      expect(replay.queues).toEqual(game.queues);
      expect(game.delivered + game.queues.flat().length).toBe(night.total);
    }
  });

  it('rejects malformed, impossible and conflicting saves', () => {
    for (const input of [
      null,
      Array(11).fill([]),
      [[[0, 8]]],
      [[[-1, 1]]],
      [
        [
          [0, 1],
          [1, 2],
        ],
      ],
      [[[0, 1]], [[0, 4]]],
      [[[END, 1]]],
    ]) {
      expect(decode(night, input)).toBeNull();
    }
  });
});
