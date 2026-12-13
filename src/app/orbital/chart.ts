import {
  GATE_RADIUS,
  handleScale,
  HEIGHT,
  HZ,
  moonAt,
  PORT_RADIUS,
  WIDTH,
  type Body,
  type Flight,
  type Point,
  type Sample,
} from './flight';
import type { Mission } from './missions';

type Pen = CanvasRenderingContext2D;
const ink = '#131310',
  space = '#141830',
  paper = '#fdfbf3',
  blue = '#74c0fc',
  yellow = '#ffd43b',
  lime = '#a8e84a',
  pink = '#ff90e8';
const TAU = Math.PI * 2;
const palettes = [
  ['#ffa94d', '#ffd43b', '#f26956', '#aa395c'],
  ['#74c0fc', '#99e9f2', '#467adc', '#443394'],
  ['#b197fc', '#ff90e8', '#9161dc', '#5635a4'],
  ['#63e6be', '#c0eb75', '#21b7a5', '#16637d'],
];

function disc(ctx: Pen, x: number, y: number, r: number, fill: string, stroke?: string, width = 2) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

function sky(ctx: Pen) {
  ctx.fillStyle = space;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.strokeStyle = '#252b49';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < WIDTH; i += 40) {
    ctx.moveTo(i, 0);
    ctx.lineTo(i, HEIGHT);
    ctx.moveTo(0, i);
    ctx.lineTo(WIDTH, i);
  }
  ctx.stroke();
  // Same star positions on every redraw, including a retry.
  let seed = 866;
  const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 2 ** 32;
  for (let i = 0; i < 300; i++) {
    const x = rand() * WIDTH,
      y = rand() * HEIGHT;
    disc(ctx, x, y, 0.6 + rand() * 1.25, i % 4 ? '#686e98' : paper);
    if (i % 21 === 0) {
      ctx.fillStyle = i % 2 ? blue : paper;
      ctx.fillRect(x - 1, y - 5, 2, 10);
      ctx.fillRect(x - 5, y - 1, 10, 2);
    }
  }
}

function planet(ctx: Pen, body: Body, index: number, ringed: boolean) {
  const [base, light, stripe, shade] = palettes[index % palettes.length];
  const r = body.radius;
  ctx.save();
  ctx.translate(body.x, body.y);
  ctx.rotate(index % 2 ? 0.31 : -0.32);
  function ring(start: number, end: number) {
    for (const [color, width, size] of [
      [ink, 14, 1.52],
      [light, 9, 1.52],
      [base, 2, 1.7],
    ] as const) {
      ctx.beginPath();
      ctx.ellipse(0, 0, r * size, r * 0.32, 0, start, end);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }
  if (ringed) ring(Math.PI, TAU);
  disc(ctx, 0, 0, r, base, paper, 4);
  ctx.save();
  ctx.clip();
  // Curved belts and the night-side terminator are clipped to the planet.
  for (const [height, width, color] of [
    [-0.8, 0.19, stripe],
    [-0.58, 0.1, light],
    [-0.3, 0.25, stripe],
    [-0.1, 0.07, light],
    [0.2, 0.15, stripe],
    [0.48, 0.23, light],
    [0.72, 0.14, stripe],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(-r, height * r);
    ctx.quadraticCurveTo(0, (height + 0.38) * r, r, height * r);
    ctx.strokeStyle = color;
    ctx.lineWidth = r * width;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(-r * 0.33, -r * 0.16, r * 0.21, r * 0.085, 0, 0, TAU);
  ctx.fillStyle = light;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
  ctx.bezierCurveTo(r * 0.76, r * 0.65, r * 0.74, -r * 0.68, 0, -r);
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.restore();
  if (ringed) ring(0, Math.PI);
  ctx.restore();
}

function station(ctx: Pen, p: Point, arrived: boolean) {
  ctx.save();
  ctx.translate(p.x, p.y);
  disc(ctx, 0, 0, PORT_RADIUS, arrived ? lime : space, lime, 5);
  ctx.strokeStyle = arrived ? space : lime;
  ctx.lineWidth = 4;
  ctx.strokeRect(-10, -10, 20, 20);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = lime;
    ctx.fillRect(-6, -38, 12, 10);
    ctx.rotate(Math.PI / 2);
  }
  disc(ctx, 0, 0, 4, arrived ? space : lime);
  ctx.restore();
}

function probe(ctx: Pen, p: Sample) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.atan2(p.vy, p.vx));
  ctx.fillStyle = paper;
  ctx.fillRect(-2, -24, 4, 48);
  for (const y of [-27, 12]) {
    ctx.fillStyle = blue;
    ctx.fillRect(-12, y, 21, 15);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.strokeRect(-12, y, 21, 15);
    ctx.fillStyle = space;
    ctx.fillRect(-6, y, 2, 15);
    ctx.fillRect(1, y, 2, 15);
  }
  ctx.fillStyle = yellow;
  ctx.fillRect(-17, -6, 9, 12);
  ctx.fillStyle = paper;
  ctx.fillRect(-12, -9, 24, 18);
  ctx.strokeStyle = ink;
  ctx.strokeRect(-12, -9, 24, 18);
  disc(ctx, 4, 0, 5, blue, ink);
  ctx.beginPath();
  ctx.arc(20, 0, 9, Math.PI / 2, (3 * Math.PI) / 2);
  ctx.fillStyle = yellow;
  ctx.fill();
  ctx.restore();
}

function trail(ctx: Pen, path: Sample[], end: number, color: string, dashes: number[]) {
  ctx.beginPath();
  ctx.moveTo(path[0].x, path[0].y);
  for (let i = 2; i < end; i += 2) ctx.lineTo(path[i].x, path[i].y);
  ctx.lineTo(path[end].x, path[end].y);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.strokeStyle = color;
  ctx.setLineDash(dashes);
  ctx.stroke();
  ctx.setLineDash([]);
}

export interface ChartState {
  mission: Mission;
  index: number;
  flight: Flight;
  tick: number;
  planning: boolean;
  extended: boolean;
  previous: Flight | null;
}

export function chart(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  const background = canvas.ownerDocument.createElement('canvas');
  background.width = canvas.width;
  background.height = canvas.height;
  const layer = background.getContext('2d')!;
  ctx.scale(canvas.width / WIDTH, canvas.height / HEIGHT);
  layer.scale(canvas.width / WIDTH, canvas.height / HEIGHT);
  let cached: Mission | undefined;
  return ({ mission, index, flight, tick, planning, extended, previous }: ChartState) => {
    if (cached !== mission) {
      sky(layer);
      mission.bodies.forEach((b, i) => {
        if (b.moon) {
          layer.setLineDash([6, 8]);
          disc(layer, b.x, b.y, b.moon.distance, '', '#9198c1');
          layer.setLineDash([]);
        }
        planet(layer, b, index + i, index === 0 || index === 4);
      });
      cached = mission;
    }
    ctx.drawImage(background, 0, 0, WIDTH, HEIGHT);
    const current = flight.samples[tick];
    const end = flight.samples.length - 1;
    if (previous && planning)
      trail(ctx, previous.samples, previous.samples.length - 1, '#a091c6', [7, 10]);
    if (planning) {
      const until = extended ? end : Math.min(end, 2 * HZ);
      trail(ctx, flight.samples, until, paper, [2, 11]);
      const tip = flight.samples[until];
      disc(ctx, tip.x, tip.y, 5, paper);
      // The tip of this arrow is also the drag handle for launch speed.
      const { x, y, vx, vy } = current;
      const scale = handleScale(mission.start);
      const handle = { x: x + vx * scale, y: y + vy * scale };
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(handle.x, handle.y);
      ctx.lineWidth = 4;
      ctx.strokeStyle = blue;
      ctx.stroke();
      disc(ctx, handle.x, handle.y, 9, blue, paper, 3);
    } else {
      trail(ctx, flight.samples, tick, blue, []);
      disc(ctx, mission.start.x, mission.start.y, 6, paper);
    }
    for (const b of mission.bodies) {
      if (!b.moon) continue;
      const moon = moonAt(b, tick / HZ);
      disc(ctx, moon.x, moon.y, moon.radius, '#b8bfdb', paper);
      disc(ctx, moon.x - 7, moon.y - 6, 5, '#686e98');
      disc(ctx, moon.x + 6, moon.y + 7, 7, '#8a91b4');
    }
    mission.gates.forEach(({ x, y }, i) => {
      const passed = i < current.passed;
      disc(ctx, x, y, GATE_RADIUS, passed ? yellow : space, yellow, 4);
      ctx.fillStyle = passed ? ink : yellow;
      ctx.font = 'bold 28px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(passed ? '✓' : String(i + 1), x, y + 1);
    });
    station(ctx, mission.port, tick === end && flight.outcome === 'docked');
    if (tick === end && flight.outcome !== 'docked') {
      const x = Math.min(WIDTH - 16, Math.max(16, current.x)),
        y = Math.min(HEIGHT - 16, Math.max(16, current.y));
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = pink;
      ctx.fillRect(-14, -3, 28, 6);
      ctx.fillRect(-3, -14, 6, 28);
      ctx.restore();
    } else probe(ctx, current);
  };
}
