import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { PageHeaderComponent } from '../components/shared/page-header.component';
import { registerTranslations } from '../i18n/dictionaries';
import { LanguageService } from '../i18n/language.service';
import { EVOLUTION_EN } from '../i18n/pages/evolution.en';
import { injectStorage } from '../storage';
import { drawCreature, habitat } from '../evolution/habitat';
import {
  DURATION,
  FAMILIES,
  GOAL,
  HEIGHT,
  HZ,
  LIMIT,
  MAX_TRAIT,
  SEASONS,
  TRAITS,
  WIDTH,
  World,
  offspringCount,
  type Family,
  type Trait,
} from '../evolution/world';

registerTranslations('en', EVOLUTION_EN);
const BEST = 'evolution-best';

@Component({
  selector: 'app-creature',
  template:
    '<canvas #portrait width="54" height="54" aria-hidden="true" class="w-10 h-10 mx-auto"></canvas>',
})
class CreatureComponent {
  readonly family = input.required<Family>();
  private readonly portrait = viewChild.required<ElementRef<HTMLCanvasElement>>('portrait');
  constructor() {
    afterNextRender(() => {
      const ctx = this.portrait().nativeElement.getContext('2d')!;
      ctx.translate(27, 27);
      ctx.scale(3, 3);
      drawCreature(ctx, this.family());
    });
  }
}

@Component({
  selector: 'app-evolution-page',
  imports: [PageHeaderComponent, CreatureComponent],
  templateUrl: './evolution.component.html',
  styleUrl: './evolution.component.css',
  host: {
    '(document:visibilitychange)': 'pause()',
    '(window:blur)': 'pause()',
    '(document:focusin)': 'checkDialog()',
  },
})
export class EvolutionPageComponent {
  readonly i18n = inject(LanguageService);
  private readonly document = inject(DOCUMENT);
  private readonly storage = injectStorage();
  private readonly field = viewChild.required<ElementRef<HTMLCanvasElement>>('field');
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  private draw?: ReturnType<typeof habitat>;
  private quiet = false;
  private frame = 0;
  private last = 0;
  private remainder = 0;

  readonly world = signal(new World(42), { equal: () => false });
  readonly phase = signal<'setup' | 'running' | 'paused' | 'report'>('setup');
  readonly family = signal<Family>('pip');
  readonly trait = signal<Trait>('stamina');
  readonly speed = signal(1);
  readonly best = signal(0);
  readonly goal = GOAL;
  readonly generations = SEASONS.length;
  readonly max = MAX_TRAIT;
  readonly width = WIDTH;
  readonly height = HEIGHT;
  readonly duration = DURATION;
  readonly colors = {
    pip: 'var(--color-pop-pink)',
    fin: 'var(--color-pop-sky)',
    bud: 'var(--color-pop-lime)',
  };
  readonly seasons = {
    meadow: 'evolution.meadow',
    mist: 'evolution.mist',
    frost: 'evolution.frost',
    drought: 'evolution.drought',
    bloom: 'evolution.bloom',
    winter: 'evolution.winter',
  } as const;
  readonly traitNames = {
    speed: 'evolution.speed',
    sight: 'evolution.sight',
    stamina: 'evolution.stamina',
  } as const;
  readonly effects = {
    speed: 'evolution.fast',
    sight: 'evolution.far',
    stamina: 'evolution.slow',
  } as const;
  readonly results = {
    won: 'evolution.won',
    lost: 'evolution.lost',
    extinct: 'evolution.extinct',
  } as const;
  readonly remaining = computed(() => Math.ceil((DURATION - this.world().tick) / HZ));
  readonly cropIn = computed(() => {
    const w = this.world();
    return w.nextCrop ? Math.ceil((w.nextCrop - w.tick) / HZ) : null;
  });
  readonly current = computed(() => this.world().history.at(-1)!);
  readonly alive = computed(() => this.world().creatures.filter((c) => c.energy > 0));
  readonly groups = computed(() =>
    FAMILIES.map((name) => {
      const members = this.alive().filter((c) => c.family === name);
      const weakest = members.reduce<(typeof members)[number] | undefined>(
        (lowest, c) => (!lowest || lowest.energy > c.energy ? c : lowest),
        undefined,
      );
      return {
        name,
        count: members.length,
        weakest,
        offspring: members.reduce((sum, c) => sum + offspringCount(c), 0),
      };
    }),
  );
  readonly traits = computed(() => {
    const members = this.world().creatures.filter((c) => c.family === this.family());
    return TRAITS.map((key) => {
      const mean = members.reduce((sum, c) => sum + c.genes[key], 0) / (members.length || 1);
      return { key, mean, full: mean === MAX_TRAIT };
    });
  });
  readonly report = computed(() => {
    const w = this.world();
    const before = w.history[w.generation - 1];
    return FAMILIES.map((name) => ({
      name,
      from: before.counts[name],
      to: this.current().counts[name],
    }));
  });

  constructor() {
    afterNextRender(() => {
      this.draw = habitat(this.field().nativeElement);
      this.quiet = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const best = Number(this.storage.get(BEST));
      if (Number.isInteger(best) && best >= GOAL && best <= LIMIT) this.best.set(best);
      this.render();
    });
    inject(DestroyRef).onDestroy(() => {
      if (this.frame) cancelAnimationFrame(this.frame);
    });
  }

  private render() {
    const w = this.world();
    this.draw?.(w, this.quiet);
    this.world.set(w);
  }

  selectFamily(family: Family) {
    this.family.set(family);
    if (this.traits().some((t) => t.key === this.trait() && t.full)) {
      this.trait.set(this.traits().find((t) => !t.full)?.key ?? 'stamina');
    }
  }

  start() {
    if (this.phase() === 'setup') {
      this.world().boost(this.family(), this.trait());
      this.panel().nativeElement.scrollIntoView({ block: 'start' });
      this.remainder = 0;
      this.render();
    } else if (this.phase() !== 'paused') return;
    this.phase.set('running');
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.animate);
  }

  private readonly animate = () => {
    const now = performance.now();
    this.remainder += ((now - this.last) * HZ * this.speed()) / 1000;
    this.last = now;
    const steps = Math.floor(this.remainder);
    if (steps > 0) {
      this.remainder -= steps;
      this.advance(steps);
    }
    if (this.phase() === 'running') this.frame = requestAnimationFrame(this.animate);
  };

  private advance(steps: number) {
    const w = this.world();
    for (let i = 0; i < steps && !w.finished; i++) w.step();
    this.render();
    if (w.finished) {
      this.phase.set('report');
      if (w.result === 'won' && this.current().population > this.best()) {
        this.best.set(this.current().population);
        this.storage.set(BEST, String(this.best()));
      }
    }
  }

  pause() {
    if (this.phase() !== 'running') return;
    cancelAnimationFrame(this.frame);
    this.phase.set('paused');
  }

  checkDialog() {
    if (this.document.querySelector('dialog[open]')) this.pause();
  }

  skip() {
    this.pause();
    this.advance(DURATION);
  }

  feedAt(event: MouseEvent) {
    const rect = this.field().nativeElement.getBoundingClientRect();
    this.feed(
      ((event.clientX - rect.left) * WIDTH) / rect.width,
      ((event.clientY - rect.top) * HEIGHT) / rect.height,
    );
  }

  feed(x: number, y: number) {
    if (this.phase() !== 'running' && this.phase() !== 'paused') return;
    this.world().drop({ x, y });
    this.render();
  }

  next() {
    this.world().advance();
    this.render();
    const counts = this.current().counts;
    this.selectFamily(counts[this.family()] ? this.family() : FAMILIES.find((f) => counts[f] > 0)!);
    this.phase.set('setup');
  }

  restart(same: boolean) {
    const seed = this.world().seed;
    this.world.set(new World(same ? seed : 1 + ((seed + Math.floor(Math.random() * 9998)) % 9999)));
    this.family.set('pip');
    this.trait.set('stamina');
    this.phase.set('setup');
    this.render();
  }
}
