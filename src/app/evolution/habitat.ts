import { WIDTH, HEIGHT, type World, type Family } from './world';

type Pen = CanvasRenderingContext2D;
const ink = '#131310';
const paper = '#fdfbf3';
const colors: Record<Family, [string, string]> = {
  pip: ['#ff90e8', '#d6336c'],
  fin: ['#74c0fc', '#1864ab'],
  bud: ['#a8e84a', '#287234'],
};

// Pixel sprites share a face, with distinct silhouettes even without colour.
function block(ctx: Pen, color: string, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

export function drawCreature(ctx: Pen, family: Family, step = 0, blink = false) {
  const [base, shade] = colors[family];
  const rect = (color: string, x: number, y: number, w: number, h: number) =>
    block(ctx, color, x, y, w, h);
  if (family === 'pip') {
    for (const x of [-5, 1]) {
      rect(ink, x, -8, 4, 7);
      rect(base, x + 1, -7, 2, 6);
      rect(shade, x + 2, -6, 1, 4);
    }
  } else if (family === 'fin') {
    for (const x of [-8, 4]) {
      rect(ink, x, -4, 4, 7);
      rect(ink, x + 1, -5, 2, 9);
      rect(shade, x + 1, -3, 2, 5);
      rect(base, x + 1, -3, 2, 2);
    }
  } else {
    rect(ink, -1, -6, 2, 4);
    rect(ink, -5, -8, 5, 4);
    rect(ink, 0, -7, 5, 3);
    rect('#63e6be', -4, -7, 3, 2);
    rect('#63e6be', 1, -6, 3, 1);
  }
  rect(ink, -6, -2, 12, 7);
  rect(ink, -5, -3, 10, 9);
  rect(ink, -4, -4, 8, 2);
  rect(shade, -5, -1, 10, 5);
  rect(shade, -4, 3, 8, 2);
  rect(base, -5, -1, 10, 4);
  rect(base, -4, -2, 8, 6);
  rect(base, -3, -3, 6, 2);
  rect(paper, -3, -2, 2, 1);
  rect(paper, -2, 2, 6, 2);
  for (const x of [-2, 3]) rect(ink, x, 0, 1, blink ? 1 : 2);
  rect(ink, 0, 2, 2, 1);
  rect(ink, -4, 5, 3, 2 + step);
  rect(ink, 2, 5, 3, 2 - step);
}

function drawBerry(ctx: Pen, x: number, y: number) {
  block(ctx, ink, x - 4, y - 4, 8, 10);
  block(ctx, ink, x - 6, y - 2, 12, 6);
  block(ctx, '#d6336c', x - 4, y - 2, 8, 5);
  block(ctx, '#ff90e8', x - 3, y - 2, 3, 2);
  block(ctx, ink, x, y - 7, 2, 4);
  block(ctx, '#287234', x + 2, y - 8, 4, 3);
}

// A small cached backdrop keeps the decorative pixels out of the simulation and its RNG.
function terrain(ctx: Pen, season: World['season']) {
  const [grass, patch, tuft] = {
    meadow: ['#b8e4a5', '#aadd93', '#80bd6f'],
    mist: ['#bcdfd7', '#acd5ce', '#81b6af'],
    bloom: ['#d2ed99', '#c4e88a', '#95c661'],
    frost: ['#d0edfa', '#bce2ef', '#93c1da'],
    drought: ['#ffe39b', '#f7d486', '#dcb468'],
    winter: ['#e5f7ff', '#d0edfa', '#a7cfe7'],
  }[season];
  block(ctx, grass, 0, 0, WIDTH, HEIGHT);
  for (let y = 0; y < HEIGHT; y += 12) {
    for (let x = 0; x < WIDTH; x += 12) {
      const noise =
        Math.sin(x / 47 + y / 42) + Math.sin(y / 36 - x / 61) + Math.cos(x / 27 + y / 65);
      if (noise > 0.45) block(ctx, patch, x, y, 12, 12);
    }
  }
  for (let i = 0; i < 230; i++) {
    const x = (i * 163 + i * i * 3) % WIDTH;
    const y = (i * 71 + i * i * 5) % HEIGHT;
    block(ctx, tuft, x, y, 4, 2);
    if (i % 3 === 0) {
      block(ctx, tuft, x - 2, y - 3, 2, 3);
      block(ctx, tuft, x + 4, y - 5, 2, 5);
    }
    if (i % (season === 'bloom' ? 5 : 15) === 0) {
      block(ctx, paper, x - 4, y - 7, 10, 4);
      block(ctx, paper, x - 1, y - 10, 4, 10);
      block(ctx, '#ffd43b', x - 1, y - 7, 4, 4);
    }
  }
  // Leafy border with stepped highlights.
  for (let side = 0; side < 4; side++) {
    ctx.save();
    ctx.translate([0, WIDTH, WIDTH, 0][side], [0, 0, HEIGHT, HEIGHT][side]);
    ctx.rotate((side * Math.PI) / 2);
    for (let x = 0; x < (side % 2 ? HEIGHT : WIDTH); x += 8) {
      const depth = 4 + Math.round(2 + 2 * Math.cos(x / 12) + Math.sin(x / 6)) * 2;
      block(ctx, tuft, x, 0, 8, depth + 4);
      block(ctx, season === 'winter' ? '#74c0fc' : '#287234', x, 0, 8, depth);
      if (x % 24 === 0) block(ctx, grass, x, depth - 4, 4, 2);
    }
    ctx.restore();
  }
}

export function habitat(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  const background = canvas.ownerDocument.createElement('canvas');
  background.width = WIDTH;
  background.height = HEIGHT;
  let previous: World['season'] | undefined;
  return (world: World, quiet: boolean) => {
    if (world.season !== previous) {
      terrain(background.getContext('2d')!, world.season);
      previous = world.season;
    }
    ctx.drawImage(background, 0, 0);
    for (const berry of world.food) drawBerry(ctx, Math.round(berry.x), Math.round(berry.y));
    world.creatures.forEach((c, i) => {
      const x = Math.round(c.x),
        y = Math.round(c.y);
      if (c.energy <= 0) {
        block(ctx, '#54554e', x - 4, y - 1, 10, 3);
        block(ctx, '#54554e', x, y - 5, 3, 11);
        return;
      }
      const beat = quiet ? 0 : Math.floor((world.tick + i * 4) / 5) % 2;
      block(ctx, '#54554e', x - 11, y + 12, 22, 4);
      ctx.save();
      ctx.translate(x, y - beat);
      ctx.scale(Math.cos(c.heading) < 0 ? -2 : 2, 2);
      drawCreature(ctx, c.family, beat, !quiet && (world.tick + 17 * i) % 93 < 4);
      ctx.restore();
      const top = y - 21;
      block(ctx, ink, x - 12, top, 24, 5);
      block(
        ctx,
        c.energy < 40 ? '#ff90e8' : '#ffd43b',
        x - 11,
        top + 1,
        Math.ceil(Math.min(100, c.energy) * 0.22),
        3,
      );
      if (!quiet && world.tick - c.lastBite < 12) {
        const lift = world.tick - c.lastBite;
        block(ctx, paper, x + 15, y - 12 - lift, 10, 4);
        block(ctx, paper, x + 18, y - 15 - lift, 4, 10);
      }
    });
  };
}
