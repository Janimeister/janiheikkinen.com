export const WIDTH = 800;
export const HEIGHT = 480;
export const HZ = 120;
export const TIME_LIMIT = 14;
export const MIN_SPEED = 50;
export const MAX_SPEED = 250;
export const MAX_ANGLE = 85;
export const GATE_RADIUS = 26;
export const PORT_RADIUS = 29;
const PROBE_RADIUS = 5;

export interface Point {
  x: number;
  y: number;
}
export interface Body extends Point {
  radius: number;
  mu: number;
  // A moon follows a prescribed circular orbit around this body's fixed centre.
  moon?: { distance: number; phase: number; radius: number; mu: number };
}
export interface Aim {
  angle: number;
  speed: number;
}
export interface Course {
  start: Point;
  bodies: Body[];
  gates: Point[];
  port: Point;
}
export interface Sample extends Point {
  vx: number;
  vy: number;
  passed: number;
}
export type Outcome = 'docked' | 'impact' | 'escaped' | 'timeout';
export interface Flight {
  samples: Sample[];
  outcome: Outcome;
}

export function moonAt(body: Body, seconds: number): Body {
  const { distance, phase, radius, mu } = body.moon!;
  const angle = phase + seconds * Math.sqrt(body.mu / distance ** 3);
  return {
    x: body.x + distance * Math.cos(angle),
    y: body.y + distance * Math.sin(angle),
    radius,
    mu,
  };
}

function field(bodies: Body[], position: Point, seconds: number) {
  let x = 0,
    y = 0;
  let collision = false;
  function attract(body: Body) {
    const dx = body.x - position.x;
    const dy = body.y - position.y;
    const d2 = dx * dx + dy * dy;
    if (d2 <= (body.radius + PROBE_RADIUS) ** 2) {
      collision = true;
      return;
    }
    const scale = body.mu / (d2 * Math.sqrt(d2));
    x += dx * scale;
    y += dy * scale;
  }
  for (const body of bodies) {
    attract(body);
    if (body.moon) attract(moonAt(body, seconds));
  }
  return { x, y, collision };
}

function within(a: Point, b: Point, radius: number) {
  return (a.x - b.x) ** 2 + (a.y - b.y) ** 2 <= radius ** 2;
}

// Velocity Verlet in game units. Preview and playback use the same fixed-step samples.
export function simulate(course: Course, aim: Aim): Flight {
  const angle = (aim.angle * Math.PI) / 180;
  const dt = 1 / HZ;
  let { x, y } = course.start;
  let vx = aim.speed * Math.cos(angle),
    vy = -aim.speed * Math.sin(angle);
  let passed = 0;
  const samples: Sample[] = [{ x, y, vx, vy, passed }];
  let gravity = field(course.bodies, course.start, 0);
  for (let tick = 1; tick <= TIME_LIMIT * HZ; tick++) {
    vx += (gravity.x * dt) / 2;
    vy += (gravity.y * dt) / 2;
    x += vx * dt;
    y += vy * dt;
    gravity = field(course.bodies, { x, y }, tick * dt);
    vx += (gravity.x * dt) / 2;
    vy += (gravity.y * dt) / 2;
    const sample = { x, y, vx, vy, passed };
    samples.push(sample);
    if (gravity.collision) return { samples, outcome: 'impact' };
    if (x < 0 || x > WIDTH || y < 0 || y > HEIGHT) return { samples, outcome: 'escaped' };
    if (passed < course.gates.length && within(sample, course.gates[passed], GATE_RADIUS)) {
      sample.passed = ++passed;
    }
    if (passed === course.gates.length && within(sample, course.port, PORT_RADIUS))
      return { samples, outcome: 'docked' };
  }
  return { samples, outcome: 'timeout' };
}

export function rating(speed: number, par: number) {
  return speed <= par ? 3 : speed <= par + 25 ? 2 : 1;
}

// Keep the handle on the chart even at full speed near the upper edge.
export function handleScale(start: Point) {
  return Math.min(1 / 1.5, (start.y - 12) / MAX_SPEED, (HEIGHT - start.y - 12) / MAX_SPEED);
}

export function aimAt(start: Point, p: Point): Aim {
  const dx = p.x - start.x,
    dy = start.y - p.y;
  return {
    angle: Math.max(
      -MAX_ANGLE,
      Math.min(MAX_ANGLE, Math.round((Math.atan2(dy, dx) * 180) / Math.PI)),
    ),
    speed: Math.max(
      MIN_SPEED,
      Math.min(MAX_SPEED, Math.round(Math.hypot(dx, dy) / handleScale(start))),
    ),
  };
}
