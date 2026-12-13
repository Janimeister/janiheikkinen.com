import type { Aim, Course } from './flight';

export interface Mission extends Course {
  name: 'arc' | 'dip' | 'twins' | 'assist' | 'orbit' | 'relay';
  initial: Aim;
  par: number;
  example: Aim;
}

export const MISSIONS: Mission[] = [
  {
    name: 'arc',
    initial: { angle: 31, speed: 175 },
    par: 175,
    example: { angle: 26, speed: 175 },
    start: { x: 82, y: 292 },
    bodies: [{ x: 421, y: 292, radius: 69, mu: 2500000 }],
    gates: [{ x: 326, y: 197 }],
    port: { x: 700, y: 334 },
  },
  {
    name: 'dip',
    initial: { angle: -40, speed: 160 },
    par: 135,
    example: { angle: -48, speed: 140 },
    start: { x: 82, y: 133 },
    bodies: [{ x: 392, y: 186, radius: 56, mu: 3200000 }],
    gates: [
      { x: 234, y: 260 },
      { x: 518, y: 262 },
    ],
    port: { x: 674, y: 89 },
  },
  {
    name: 'twins',
    initial: { angle: 18, speed: 165 },
    par: 130,
    example: { angle: 23, speed: 150 },
    start: { x: 80, y: 230 },
    bodies: [
      { x: 300, y: 285, radius: 45, mu: 1650000 },
      { x: 575, y: 158, radius: 49, mu: 1850000 },
    ],
    gates: [
      { x: 275, y: 180 },
      { x: 586, y: 247 },
    ],
    port: { x: 733, y: 200 },
  },
  {
    name: 'assist',
    initial: { angle: 34, speed: 120 },
    par: 95,
    example: { angle: 45, speed: 100 },
    start: { x: 88, y: 294 },
    bodies: [
      {
        x: 442,
        y: 250,
        radius: 62,
        mu: 2800000,
        moon: { distance: 140, phase: 3.2, radius: 20, mu: 480000 },
      },
    ],
    gates: [
      { x: 238, y: 184 },
      { x: 567, y: 202 },
    ],
    port: { x: 680, y: 365 },
  },
  {
    name: 'orbit',
    initial: { angle: 75, speed: 125 },
    par: 114,
    example: { angle: 85, speed: 116 },
    start: { x: 220, y: 240 },
    bodies: [{ x: 400, y: 240, radius: 54, mu: 2500000 }],
    gates: [
      { x: 381, y: 81 },
      { x: 565, y: 229 },
      { x: 400, y: 429 },
    ],
    port: { x: 257, y: 363 },
  },
  {
    name: 'relay',
    initial: { angle: -40, speed: 165 },
    par: 140,
    example: { angle: -51, speed: 146 },
    start: { x: 80, y: 230 },
    bodies: [
      { x: 300, y: 285, radius: 45, mu: 1650000 },
      {
        x: 575,
        y: 158,
        radius: 49,
        mu: 1850000,
        moon: { distance: 140, phase: 3.2, radius: 20, mu: 480000 },
      },
    ],
    gates: [
      { x: 192, y: 329 },
      { x: 426, y: 350 },
      { x: 631, y: 209 },
    ],
    port: { x: 695, y: 65 },
  },
];
