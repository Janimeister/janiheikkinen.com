import { describe, expect, it } from 'vitest';
import {
  DURATION,
  FAMILIES,
  HEIGHT,
  HZ,
  LIMIT,
  MAX_TRAIT,
  SEASONS,
  TRAITS,
  WIDTH,
  World,
  offspringCount,
} from './world';

function finish(world: World) {
  for (let i = 0; i < DURATION; i++) world.step();
}

describe('Evolution.exe', () => {
  it('starts three equal families with independent genes and allows one boost per generation', () => {
    const world = new World(42);
    expect(world.history[0].counts).toEqual({ pip: 5, fin: 5, bud: 5 });
    world.boost('pip', 'speed');
    world.boost('pip', 'sight');
    expect(
      world.creatures
        .filter((c) => c.family === 'pip')
        .every((c) => c.genes.speed === 5 && c.genes.sight === 2),
    ).toBe(true);
    expect(world.creatures[1].genes.speed).toBe(2);
    expect(new World(42).creatures[0].genes.speed).toBe(4);
  });

  it('steers towards food, consumes each berry once and limits extra food', () => {
    const world = new World(9);
    const c = world.creatures[0];
    const start = c.x;
    world.creatures = [c];
    world.food = [{ x: start + 25, y: c.y }];
    c.heading = Math.PI;
    world.step();
    expect(c.x).toBeGreaterThan(start);
    for (let i = 0; i < 15; i++) world.step();
    expect(c.eaten).toBe(1);
    expect(world.food).toHaveLength(0);
    for (let i = 0; i < 4; i++) world.drop({ x: -10, y: HEIGHT + 1 });
    expect(world.food).toHaveLength(3);
    expect(world.food[0].x).toBeGreaterThan(0);
    expect(world.food[0].y).toBeLessThan(HEIGHT);
    expect(world.drops).toBe(0);
  });

  it('ripens two later crops exactly once', () => {
    const world = new World(42);
    for (const c of world.creatures) c.energy = 0;
    expect(world.food).toHaveLength(35);
    expect(world.nextCrop).toBe(3 * HZ);
    for (let i = 0; i < 3 * HZ; i++) world.step();
    expect(world.food).toHaveLength(53);
    expect(world.nextCrop).toBe(7 * HZ);
    finish(world);
    expect(world.food).toHaveLength(70);
    expect(world.nextCrop).toBeUndefined();
  });

  it('only fed survivors reproduce, with no more than two children each', () => {
    const c = new World(1).creatures[0];
    expect([0, 1, 2, 3, 4, 8].map((eaten) => offspringCount({ ...c, eaten }))).toEqual([
      0, 0, 1, 1, 2, 2,
    ]);
    expect(offspringCount({ ...c, eaten: 4, energy: 0 })).toBe(0);
  });

  it('ends a starving colony and cannot advance past extinction', () => {
    const world = new World(2);
    for (const c of world.creatures) c.energy = 0;
    finish(world);
    world.advance();
    world.step();
    expect(world.result).toBe('extinct');
    expect(world.history).toHaveLength(2);
    expect(world.tick).toBe(DURATION);
  });

  it('inherits from actual survivors and mutates at most one trait by one step', () => {
    const world = new World(8);
    world.boost('fin', 'sight');
    world.food = [];
    world.tick = DURATION - 1;
    for (const c of world.creatures) c.eaten = c.family === 'fin' ? 4 : 0;
    world.step();
    const parent = world.creatures[1].genes;
    world.advance();
    expect(world.creatures).toHaveLength(10);
    expect(world.creatures.every((c) => c.family === 'fin')).toBe(true);
    const differences = world.creatures.map((c) =>
      TRAITS.reduce((sum, key) => sum + Math.abs(c.genes[key] - parent[key]), 0),
    );
    expect(Math.max(...differences)).toBe(1);
    expect(Math.min(...differences)).toBe(0);
    expect(world.drops).toBe(3);
  });

  it('replays the same world and player decisions within the habitat limits', () => {
    function run(seed: number) {
      const world = new World(seed);
      for (const season of SEASONS) {
        expect(world.season).toBe(season);
        world.boost('pip', 'stamina');
        finish(world);
        for (const c of world.creatures) {
          expect(c.x >= 0 && c.x <= WIDTH && c.y >= 0 && c.y <= HEIGHT).toBe(true);
          expect(TRAITS.every((key) => c.genes[key] >= 1 && c.genes[key] <= MAX_TRAIT)).toBe(true);
        }
        const census = world.history.at(-1)!;
        expect(census.population).toBeLessThanOrEqual(LIMIT);
        expect(FAMILIES.reduce((sum, f) => sum + census.counts[f], 0)).toBe(census.population);
        world.advance();
      }
      return world;
    }
    const a = run(42);
    expect(a.result).toBe('won');
    expect(run(42).history).toEqual(a.history);
    expect(run(2).result).toBe('lost');
  });
});
