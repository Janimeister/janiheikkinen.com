export const WIDTH = 31;
export const HEIGHT = 17;
export const FLOORS = 3;
export const MAX_LIFE = 5;
export const STEPS = { up: -WIDTH, down: WIDTH, left: -1, right: 1 };
export type Direction = keyof typeof STEPS;
export type Notice =
  | 'start'
  | 'wall'
  | 'move'
  | 'gem'
  | 'heal'
  | 'key'
  | 'locked'
  | 'stairs'
  | 'flash'
  | 'hurt'
  | 'won'
  | 'lost';

export interface Run {
  seed: number;
  floor: number;
  tiles: string[];
  player: number;
  shadows: number[];
  life: number;
  gems: number;
  turns: number;
  key: boolean;
  light: number;
  charged: boolean;
  notice: Notice;
}

function random(seed: number) {
  let state = seed;
  return (size: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 2 ** 32) * size);
  };
}

export function dungeon(seed: number, floor = 1): Run {
  const pick = random(seed ^ Math.imul(floor, 0x9e3779b9));
  const tiles = Array<string>(WIDTH * HEIGHT).fill('#');
  const centers: number[] = [];
  // One room per sector, with a solid outer border and room to vary the walls.
  for (let i = 0; i < 6; i++) {
    const x = 5 + (i % 3) * 10 + pick(3) - 1,
      y = 4 + Math.floor(i / 3) * 8 + pick(3) - 1;
    centers.push(y * WIDTH + x);
    const w = 2 + pick(2),
      h = 1 + pick(2);
    for (let dy = -h; dy <= h; dy++) {
      for (let dx = -w; dx <= w; dx++) tiles[(y + dy) * WIDTH + x + dx] = '.';
    }
  }
  // Join each room to an earlier neighbour, then add a loop for escaping a chase.
  const edges = [
    [0, 1],
    [1, 2],
    [0, 3],
    [1, 4],
    [2, 5],
    [3, 4],
    [4, 5],
  ];
  const links = [0, 1, 2, pick(2) ? 3 : 5, pick(2) ? 4 : 6];
  const unused = edges.map((_, i) => i).filter((i) => !links.includes(i));
  links.push(unused[pick(unused.length)]);
  for (const edge of links) {
    const [from, to] = edges[edge];
    let p = centers[from];
    const end = centers[to];
    while (p % WIDTH !== end % WIDTH) {
      p += Math.sign((end % WIDTH) - (p % WIDTH));
      tiles[p] = '.';
    }
    while (p !== end) {
      p += Math.sign(end - p) * WIDTH;
      tiles[p] = '.';
    }
  }
  const player = centers[0];
  const [key, exit] = pick(2) ? [centers[2], centers[3]] : [centers[3], centers[5]];
  tiles[key] = 'k';
  tiles[exit] = '>';
  const spaces = tiles.map((_, i) => i).filter((i) => tiles[i] === '.' && i !== player);
  function take(pool: number[]) {
    return pool.splice(pick(pool.length), 1)[0];
  }
  for (const glyph of ['+', '+', '$', '$', '$', '$', '$']) tiles[take(spaces)] = glyph;
  const distant = spaces.filter(
    (i) =>
      Math.abs((i % WIDTH) - (player % WIDTH)) +
        Math.abs(Math.floor(i / WIDTH) - Math.floor(player / WIDTH)) >=
      8,
  );
  const shadows = Array.from({ length: floor + 1 }, () => take(distant));
  return {
    seed,
    floor,
    tiles,
    player,
    shadows,
    life: MAX_LIFE,
    gems: 0,
    turns: 0,
    key: false,
    light: 0,
    charged: true,
    notice: 'start',
  };
}

export function finished(run: Run) {
  return run.notice === 'won' || run.notice === 'lost';
}

export function flash(run: Run): Run {
  if (!run.charged || finished(run)) return run;
  return { ...run, light: 6, charged: false, notice: 'flash' };
}

// A breadth-first wave from the player lets all shadows follow corridors
// around corners. Distant shadows sleep until the player comes within range.
function chase(run: Run) {
  const distances = new Map([[run.player, 0]]);
  for (const [p, d] of distances) {
    if (d >= 7) continue;
    for (const delta of Object.values(STEPS)) {
      const n = p + delta;
      if (run.tiles[n] !== '#' && !distances.has(n)) distances.set(n, d + 1);
    }
  }
  for (const [i, p] of run.shadows.entries()) {
    const distance = distances.get(p);
    if (!distance) continue;
    for (const delta of Object.values(STEPS)) {
      const n = p + delta;
      if (distances.get(n) === distance - 1 && !run.shadows.includes(n)) {
        run.shadows[i] = n;
        break;
      }
    }
  }
}

export function walk(run: Run, dir: Direction): Run {
  if (finished(run)) return run;
  const player = run.player + STEPS[dir];
  const tile = run.tiles[player];
  if (tile === '#') return { ...run, notice: 'wall' };
  const next: Run = {
    ...run,
    tiles: run.tiles.slice(),
    shadows: run.shadows.slice(),
    player,
    turns: run.turns + 1,
    notice: 'move',
  };
  if (tile === 'k') {
    next.key = true;
    next.notice = 'key';
  } else if (tile === '$') {
    next.gems++;
    next.notice = 'gem';
  } else if (tile === '+') {
    next.life = Math.min(MAX_LIFE, next.life + 1);
    next.notice = 'heal';
  }
  if (tile !== '>') next.tiles[player] = '.';
  if (run.light) next.light--;
  else if (next.turns % 2 === 0) chase(next);
  if (next.shadows.includes(player)) {
    next.shadows = next.shadows.filter((p) => p !== player);
    if (!run.light) {
      next.life--;
      next.notice = 'hurt';
    }
  }
  if (!next.life) return { ...next, notice: 'lost' };
  if (tile === '>') {
    if (!next.key) return { ...next, notice: 'locked' };
    if (next.floor === FLOORS) return { ...next, notice: 'won' };
    return {
      ...dungeon(run.seed, next.floor + 1),
      life: next.life,
      gems: next.gems,
      turns: next.turns,
      notice: 'stairs',
    };
  }
  return next;
}
