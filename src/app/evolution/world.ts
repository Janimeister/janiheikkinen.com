export const WIDTH = 640;
export const HEIGHT = 384;
export const HZ = 30;
export const DURATION = 12 * HZ;
export const GOAL = 20;
export const LIMIT = 36;
export const MAX_TRAIT = 6;
export const FAMILIES = ['pip', 'fin', 'bud'] as const;
export type Family = (typeof FAMILIES)[number];
export const TRAITS = ['speed', 'sight', 'stamina'] as const;
export type Trait = (typeof TRAITS)[number];
export type Genes = Record<Trait, number>;
export type Point = { x: number; y: number };
interface Genome {
  family: Family;
  genes: Genes;
}
export interface Creature extends Genome, Point {
  heading: number;
  energy: number;
  eaten: number;
  lastBite: number;
}
export interface Census {
  population: number;
  counts: Record<Family, number>;
  diversity: number;
}
const founders: Record<Family, Genes> = {
  pip: { speed: 4, sight: 2, stamina: 2 },
  fin: { speed: 2, sight: 4, stamina: 2 },
  bud: { speed: 2, sight: 2, stamina: 4 },
};
export const SEASONS = [
  'meadow',
  'mist',
  'frost',
  'bloom',
  'drought',
  'mist',
  'drought',
  'winter',
] as const;
type Season = (typeof SEASONS)[number];
// Supply is fixed per season. A booming population has to compete for the same berries.
const supply: Record<Season, number> = {
  meadow: 70,
  mist: 68,
  frost: 70,
  bloom: 85,
  drought: 56,
  winter: 60,
};

function randomSequence(seed: number) {
  let state = seed;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

function census(population: Genome[]): Census {
  const counts = { pip: 0, fin: 0, bud: 0 };
  for (const creature of population) counts[creature.family]++;
  return {
    population: population.length,
    counts,
    diversity: FAMILIES.filter((f) => counts[f] > 0).length,
  };
}

function clampTrait(value: number) {
  return Math.min(MAX_TRAIT, Math.max(1, value));
}

export function offspringCount(c: Creature) {
  return c.energy > 0 ? Math.min(2, Math.floor(c.eaten / 2)) : 0;
}

function inside(value: number, size: number) {
  return Math.max(20, Math.min(size - 20, value));
}

export class World {
  readonly seed: number;
  readonly history: Census[] = [];
  creatures: Creature[] = [];
  food: Point[] = [];
  tick = 0;
  drops = 3;
  generation = 1;
  private readonly random: () => number;
  private boosted = false;
  private next: Genome[] = [];
  private crops: { tick: number; berries: Point[] }[] = [];

  constructor(seed: number) {
    this.seed = seed;
    this.random = randomSequence(seed);
    const population = Array.from({ length: 15 }, (_, i) => {
      const family = FAMILIES[i % 3];
      return { family, genes: { ...founders[family] } };
    });
    this.history.push(census(population));
    this.populate(population);
  }

  get nextCrop(): number | undefined {
    return this.crops[0]?.tick;
  }
  get season() {
    return SEASONS[this.generation - 1];
  }
  get finished() {
    return this.tick === DURATION;
  }
  get result() {
    if (!this.finished) return null;
    const { population, diversity } = this.history[this.history.length - 1];
    if (!population) return 'extinct';
    if (this.generation < SEASONS.length) return null;
    return population >= GOAL && diversity >= 2 ? 'won' : 'lost';
  }

  private populate(population: Genome[]) {
    this.tick = 0;
    this.boosted = false;
    this.drops = 3;
    // Keep the landscape reproducible even when player choices change population size.
    const landscape = randomSequence(this.seed + this.generation * 7919);
    this.food = Array.from({ length: supply[this.season] }, () => ({
      x: 20 + landscape() * (WIDTH - 40),
      y: 20 + landscape() * (HEIGHT - 40),
    }));
    const later = this.food.splice(Math.ceil(this.food.length / 2));
    this.crops = [
      { tick: 3 * HZ, berries: later.splice(0, Math.ceil(later.length / 2)) },
      { tick: 7 * HZ, berries: later },
    ];
    const cols = Math.ceil(Math.sqrt((population.length * WIDTH) / HEIGHT));
    const rows = Math.ceil(population.length / cols);
    this.creatures = population.map((genome, i) => ({
      ...genome,
      x: (((i % cols) + 0.25 + this.random() * 0.5) * WIDTH) / cols,
      y: ((Math.floor(i / cols) + 0.25 + this.random() * 0.5) * HEIGHT) / rows,
      heading: this.random() * Math.PI * 2,
      energy: 100,
      eaten: 0,
      lastBite: -100,
    }));
  }

  boost(family: Family, trait: Trait) {
    if (this.tick !== 0 || this.boosted) return;
    this.boosted = true;
    for (const c of this.creatures) {
      if (c.family === family) c.genes[trait] = clampTrait(c.genes[trait] + 1);
    }
  }

  drop(point: Point) {
    if (this.finished || !this.drops) return;
    this.food.push({ x: inside(point.x, WIDTH), y: inside(point.y, HEIGHT) });
    this.drops--;
  }

  step() {
    if (this.finished) return;
    this.tick++;
    if (this.tick === this.nextCrop) this.food.push(...this.crops.shift()!.berries);
    // Rotate first pick so the first family has no permanent tie advantage.
    for (let i = 0; i < this.creatures.length; i++) {
      const c = this.creatures[(this.tick + i) % this.creatures.length];
      if (c.energy > 0) this.forage(c);
    }
    if (this.finished) {
      this.next = this.descendants();
      this.history.push(census(this.next));
    }
  }

  private forage(c: Creature) {
    const { speed, sight, stamina } = c.genes;
    const cold = this.season === 'frost' || this.season === 'winter';
    const vision = (30 + sight * 19) * (this.season === 'mist' ? 0.55 : 1);
    const pace = (34 + speed * 10) / HZ;
    let nearest: Point | undefined;
    let distance = vision * vision;
    for (const berry of this.food) {
      const d = (berry.x - c.x) ** 2 + (berry.y - c.y) ** 2;
      if (d < distance) {
        nearest = berry;
        distance = d;
      }
    }
    if (nearest) {
      c.heading = Math.atan2(nearest.y - c.y, nearest.x - c.x);
      if (distance < 13 ** 2) {
        this.food.splice(this.food.indexOf(nearest), 1);
        c.eaten++;
        c.lastBite = this.tick;
        c.energy = Math.min(180, c.energy + 40);
      }
    } else {
      c.heading += (this.random() - 0.5) * 0.45;
    }
    const x = c.x + Math.cos(c.heading) * pace;
    const y = c.y + Math.sin(c.heading) * pace;
    c.x = inside(x, WIDTH);
    c.y = inside(y, HEIGHT);
    if (c.x !== x) c.heading = Math.PI - c.heading;
    if (c.y !== y) c.heading = -c.heading;
    const cost = 13.8 + speed * 0.48 + sight * 0.33 - stamina * 0.85 + (cold ? 2.5 : 0);
    c.energy = Math.max(0, c.energy - cost / HZ);
  }

  private descendants() {
    const children: Genome[] = [];
    for (const parent of this.creatures) {
      for (let i = 0; i < offspringCount(parent); i++) {
        const genes = { ...parent.genes };
        if (this.random() < 0.5) {
          const trait = TRAITS[Math.floor(this.random() * TRAITS.length)];
          genes[trait] = clampTrait(genes[trait] + (this.random() < 0.5 ? -1 : 1));
        }
        children.push({ family: parent.family, genes });
      }
    }
    // Shuffle before limiting the habitat so no lineage owns the first spawning spots.
    for (let i = children.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [children[i], children[j]] = [children[j], children[i]];
    }
    return children.slice(0, LIMIT);
  }

  advance() {
    if (!this.finished || this.result) return;
    this.generation++;
    this.populate(this.next);
    this.next = [];
  }
}
