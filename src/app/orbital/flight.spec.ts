import { describe, expect, it } from 'vitest';
import {
  aimAt,
  handleScale,
  HEIGHT,
  HZ,
  MAX_ANGLE,
  MAX_SPEED,
  MIN_SPEED,
  moonAt,
  rating,
  simulate,
  TIME_LIMIT,
  type Course,
} from './flight';
import { MISSIONS } from './missions';

const empty: Course = { start: { x: 60, y: 200 }, port: { x: 700, y: 200 }, gates: [], bodies: [] };
const straight = { angle: 0, speed: 100 };

describe('Orbital flight model', () => {
  it('coasts in a straight line and requires every gate in order before docking', () => {
    const gates = [
      { x: 220, y: 200 },
      { x: 500, y: 200 },
    ];
    const flight = simulate({ ...empty, gates }, straight);
    expect(flight.outcome).toBe('docked');
    expect(flight.samples[HZ].x).toBeCloseTo(160);
    expect(flight.samples.at(-1)?.passed).toBe(2);
    const reverse = simulate({ ...empty, gates: gates.reverse() }, straight);
    expect(reverse.outcome).toBe('escaped');
    expect(reverse.samples.at(-1)?.passed).toBe(1);
  });

  it('stops at a surface before a gate behind the planet', () => {
    const course = {
      ...empty,
      bodies: [{ x: 300, y: 200, radius: 50, mu: 1000000 }],
      gates: [{ x: 350, y: 200 }],
    };
    const flight = simulate(course, straight);
    expect(flight.outcome).toBe('impact');
    // Contact starts when the five-unit probe centre reaches x = 245.
    expect(flight.samples.at(-2)?.x).toBeLessThan(245);
    expect(flight.samples.at(-1)?.x).toBeGreaterThanOrEqual(245);
    expect(flight.samples.at(-1)?.x).toBeLessThan(250);
    expect(flight.samples.at(-1)?.passed).toBe(0);
  });

  it('holds a circular orbit at the expected radius until timeout', () => {
    const body = { x: 400, y: 240, radius: 40, mu: 1500000 };
    const course = { ...empty, start: { x: 250, y: 240 }, bodies: [body] };
    const flight = simulate(course, { angle: 90, speed: 100 });
    expect(flight.outcome).toBe('timeout');
    expect(flight.samples).toHaveLength(TIME_LIMIT * HZ + 1);
    const drift = flight.samples.map((p) => Math.abs(Math.hypot(p.x - body.x, p.y - body.y) - 150));
    expect(Math.max(...drift)).toBeLessThan(0.01);
  });

  it('uses the moving moon to change the flyby speed and destination', () => {
    const course = MISSIONS[3];
    const body = course.bodies[0];
    const moon = moonAt(body, 2);
    expect(Math.hypot(moon.x - body.x, moon.y - body.y)).toBeCloseTo(body.moon!.distance);
    const assisted = simulate(course, course.example);
    const end = assisted.samples.at(-1)!;
    expect(Math.hypot(end.vx, end.vy)).toBeGreaterThan(2 * course.example.speed);
    expect(
      simulate({ ...course, bodies: [{ ...body, moon: undefined }] }, course.example).outcome,
    ).toBe('escaped');
  });

  it('maps a drag into bounded launch settings with positive angles pointing up', () => {
    expect(aimAt(empty.start, { x: 160, y: 100 })).toEqual({ angle: 45, speed: 212 });
    expect(aimAt(empty.start, { x: 60, y: 201 })).toEqual({ angle: -MAX_ANGLE, speed: MIN_SPEED });
    expect(aimAt(empty.start, { x: 790, y: 200 })).toEqual({ angle: 0, speed: MAX_SPEED });
  });

  it('keeps the handle in reach at the steepest angle for every launch site', () => {
    for (const { start } of MISSIONS) {
      for (const angle of [-MAX_ANGLE, MAX_ANGLE]) {
        const sample = simulate({ ...empty, start }, { angle, speed: MAX_SPEED }).samples[0];
        const scale = handleScale(start);
        const point = { x: start.x + sample.vx * scale, y: start.y + sample.vy * scale };
        expect(point.y).toBeGreaterThan(10);
        expect(point.y).toBeLessThan(HEIGHT - 10);
        expect(aimAt(start, point)).toEqual({ angle, speed: MAX_SPEED });
      }
    }
  });

  it('rewards slower launches at both rating boundaries', () => {
    expect([99, 100, 101, 125, 126].map((n) => rating(n, 100))).toEqual([3, 3, 2, 2, 1]);
  });

  // Independent solutions prove that every three-star target is reachable from the controls.
  const solutions = [
    [36, 128],
    [-59, 116],
    [48, 82],
    [59, 81],
    [84, 111],
    [-60, 125],
  ];
  it.each(MISSIONS.map((mission, i) => ({ mission, name: mission.name, solution: solutions[i] })))(
    '$name has a valid hint and a three-star route',
    ({ mission, solution }) => {
      const [angle, speed] = solution;
      expect(rating(speed, mission.par)).toBe(3);
      expect(simulate(mission, mission.initial).outcome).not.toBe('docked');
      for (const aim of [mission.example, { angle, speed }]) {
        expect(Math.abs(aim.angle)).toBeLessThanOrEqual(MAX_ANGLE);
        expect(aim.speed).toBeGreaterThanOrEqual(MIN_SPEED);
        expect(aim.speed).toBeLessThanOrEqual(MAX_SPEED);
        const flight = simulate(mission, aim);
        expect(flight.outcome).toBe('docked');
        expect(flight.samples.at(-1)?.passed).toBe(mission.gates.length);
      }
    },
  );
});
