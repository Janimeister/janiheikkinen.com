import { describe, expect, it } from 'vitest';
import {
  dungeon,
  STEPS,
  WIDTH,
  HEIGHT,
  walk,
  flash,
  MAX_LIFE,
  finished,
  type Direction,
} from './dungeon';

describe('ASCII Abyss', () => {
  it('generates connected rooms with a sealed border and distinct starting positions', () => {
    for (let seed = 1; seed <= 60; seed++) {
      for (let floor = 1; floor <= 3; floor++) {
        const run = dungeon(seed, floor);
        const reachable = new Set([run.player]);
        for (const p of reachable) {
          for (const delta of Object.values(STEPS)) {
            const n = p + delta;
            if (run.tiles[n] && run.tiles[n] !== '#') reachable.add(n);
          }
        }
        const border = run.tiles.filter(
          (_, p) =>
            p < WIDTH || p >= WIDTH * (HEIGHT - 1) || p % WIDTH === 0 || p % WIDTH === WIDTH - 1,
        );
        expect(border.every((c) => c === '#')).toBe(true);
        expect(reachable.size).toBe(run.tiles.filter((c) => c !== '#').length);
        expect(
          ['k', '>', '+', '$'].map((glyph) => run.tiles.filter((c) => c === glyph).length),
        ).toEqual([1, 1, 2, 5]);
        expect(new Set([...run.shadows, run.player]).size).toBe(floor + 2);
        expect([...run.shadows, run.player].every((p) => run.tiles[p] === '.')).toBe(true);
      }
    }
  });
  it('replays a seed exactly but changes the floor plan with the seed', () => {
    expect(dungeon(13)).toEqual(dungeon(13));
    expect(dungeon(14).tiles).not.toEqual(dungeon(13).tiles);
  });
  it('leaves locked stairs intact, blocks walls without a turn and collects a key once', () => {
    const g = dungeon(13);
    g.tiles[g.player + 1] = '#';
    expect(walk(g, 'right').turns).toBe(0);
    g.tiles[g.player + 1] = '>';
    const locked = walk(g, 'right');
    expect(locked.notice).toBe('locked');
    expect(locked.tiles[locked.player]).toBe('>');
    g.tiles[g.player + 1] = 'k';
    const next = walk(g, 'right');
    expect(next.key).toBe(true);
    expect(next.tiles[next.player]).toBe('.');
    expect(g.tiles[next.player]).toBe('k');
  });
  it('consumes treasure and heals up to the life limit', () => {
    const g = dungeon(13);
    g.tiles[g.player + 1] = '$';
    g.tiles[g.player + 2] = '+';
    const rich = walk({ ...g, life: MAX_LIFE - 1 }, 'right');
    expect(rich.gems).toBe(1);
    expect(walk(rich, 'right').life).toBe(MAX_LIFE);
    expect(walk({ ...rich, life: MAX_LIFE }, 'right').life).toBe(MAX_LIFE);
  });
  it('chases every other step, freezes for six moves and ends a run on the last hit', () => {
    const g = dungeon(13);
    g.shadows = [g.player + 3];
    g.life = 1;
    const start = walk(g, 'right');
    expect(start.shadows).toEqual(g.shadows);
    const lost = walk(start, 'right');
    expect(lost.notice).toBe('lost');
    expect(walk(lost, 'left')).toBe(lost);
    let bright = flash(start);
    expect(flash(bright)).toBe(bright);
    bright = walk(bright, 'right');
    expect(bright.shadows).toEqual(g.shadows);
    bright = walk(bright, 'right');
    expect(bright.shadows).toEqual([]);
    for (const direction of ['left', 'right', 'left', 'right'] as const)
      bright = walk(bright, direction);
    expect(bright.light).toBe(0);
    expect(bright.life).toBe(1);
    expect(flash(bright)).toBe(bright);
  });
  it('can escape all three floors of the starting dungeon carrying collected gold', () => {
    let g = dungeon(13);
    const routes = [
      'drddddddrrrrfrrrddrrrrrrrrrruurr',
      'rrrfrrrrrrruurrrrrrrrrrdrrullllllllddlllllllllllddlllddddd',
      'rrrrrrfrruurrrrrrrrrrddrruullllllddlldddddddlllllllllll',
    ];
    const keys: Record<string, Direction> = { u: 'up', d: 'down', l: 'left', r: 'right' };
    for (const [i, row] of routes.entries()) {
      expect(g.floor).toBe(i + 1);
      expect(g.key).toBe(false);
      expect(g.charged).toBe(true);
      for (const code of row) g = code === 'f' ? flash(g) : walk(g, keys[code]);
    }
    expect(g.notice).toBe('won');
    expect(g.gems).toBe(6);
    expect(finished(g)).toBe(true);
    expect(walk(g, 'up')).toBe(g);
  });
});
