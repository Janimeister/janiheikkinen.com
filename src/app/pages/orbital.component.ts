import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { PageHeaderComponent } from '../components/shared/page-header.component';
import { registerTranslations } from '../i18n/dictionaries';
import { LanguageService } from '../i18n/language.service';
import { ORBITAL_EN } from '../i18n/pages/orbital.en';
import { chart } from '../orbital/chart';
import {
  aimAt,
  HEIGHT,
  HZ,
  MAX_ANGLE,
  MAX_SPEED,
  MIN_SPEED,
  rating,
  simulate,
  WIDTH,
  type Aim,
  type Flight,
} from '../orbital/flight';
import { MISSIONS } from '../orbital/missions';
import { injectStorage } from '../storage';

registerTranslations('en', ORBITAL_EN);
const RECORDS = 'orbital-stars';
const controls = [
  { key: 'angle', name: 'orbital.angle', min: -MAX_ANGLE, max: MAX_ANGLE },
  { key: 'speed', name: 'orbital.power', min: MIN_SPEED, max: MAX_SPEED },
] as const;

@Component({
  selector: 'app-orbital-page',
  imports: [PageHeaderComponent],
  templateUrl: './orbital.component.html',
  styleUrl: './orbital.component.css',
  host: {
    '(window:blur)': 'pause()',
    '(document:visibilitychange)': 'pause()',
    '(document:focusin)': 'checkDialog()',
  },
})
export class OrbitalPageComponent {
  readonly i18n = inject(LanguageService);
  private readonly storage = injectStorage();
  private readonly document = inject(DOCUMENT);
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  private frame = 0;
  private since = 0;
  private drag: number | null = null;

  readonly controls = controls;
  readonly missions = MISSIONS;
  readonly names = {
    arc: 'orbital.arc',
    dip: 'orbital.dip',
    twins: 'orbital.twins',
    assist: 'orbital.assist',
    orbit: 'orbital.orbit',
    relay: 'orbital.relay',
  } as const;
  readonly briefs = {
    arc: 'orbital.arcTip',
    dip: 'orbital.dipTip',
    twins: 'orbital.twinsTip',
    assist: 'orbital.assistTip',
    orbit: 'orbital.orbitTip',
    relay: 'orbital.relayTip',
  } as const;
  readonly outcomes = {
    impact: 'orbital.impact',
    escaped: 'orbital.escaped',
    timeout: 'orbital.timeout',
    docked: 'orbital.docked',
  } as const;
  readonly index = signal(0);
  readonly mission = computed(() => MISSIONS[this.index()]);
  readonly phase = signal<'plan' | 'flying' | 'paused' | 'end'>('plan');
  readonly aim = signal<Aim>(MISSIONS[0].initial);
  readonly flight = computed(() => simulate(this.mission(), this.aim()));
  readonly previous = signal<Flight | null>(null);
  readonly extended = signal(false);
  readonly hint = signal(false);
  readonly tick = signal(0);
  readonly seconds = computed(() => (this.tick() / HZ).toFixed(1));
  readonly current = computed(() => this.flight().samples[this.tick()]);
  readonly velocity = computed(() => Math.round(Math.hypot(this.current().vx, this.current().vy)));
  readonly stars = signal(MISSIONS.map(() => 0));
  readonly total = computed(() => this.stars().reduce((sum, n) => sum + n, 0));
  readonly complete = computed(() => this.stars().every((n) => n > 0));
  readonly earned = computed(() => rating(this.aim().speed, this.mission().par));
  readonly nextIndex = computed(() => {
    const next = (this.index() + 1) % MISSIONS.length;
    return (
      MISSIONS.map((_, i) => (i + next) % MISSIONS.length).find((i) => !this.stars()[i]) ?? next
    );
  });

  constructor() {
    afterNextRender(() => {
      const saved = this.storage.get(RECORDS) ?? '';
      if (saved.length === MISSIONS.length && /^[0-3]+$/.test(saved))
        this.stars.set([...saved].map(Number));
    });
    let draw: ReturnType<typeof chart> | undefined;
    afterRenderEffect(() => {
      draw ??= chart(this.canvas().nativeElement);
      draw({
        mission: this.mission(),
        index: this.index(),
        flight: this.flight(),
        tick: this.tick(),
        planning: this.phase() === 'plan',
        extended: this.extended(),
        previous: this.previous(),
      });
    });
    inject(DestroyRef).onDestroy(() => {
      if (this.frame) cancelAnimationFrame(this.frame);
    });
  }

  select(index: number) {
    this.reset();
    this.index.set(index);
    this.aim.set(MISSIONS[index].initial);
    this.previous.set(null);
    this.hint.set(false);
  }

  adjust(key: keyof Aim, value: number) {
    this.aim.update((aim) => ({ ...aim, [key]: value }));
  }

  startDrag(event: PointerEvent) {
    if (this.phase() !== 'plan' || event.button !== 0 || !event.isPrimary) return;
    this.drag = event.pointerId;
    this.canvas().nativeElement.setPointerCapture(event.pointerId);
    this.move(event);
  }

  move(event: PointerEvent) {
    if (event.pointerId !== this.drag || this.phase() !== 'plan') return;
    const rect = this.canvas().nativeElement.getBoundingClientRect();
    const p = {
      x: ((event.clientX - rect.left) * WIDTH) / rect.width,
      y: ((event.clientY - rect.top) * HEIGHT) / rect.height,
    };
    this.aim.set(aimAt(this.mission().start, p));
  }

  release() {
    this.drag = null;
  }

  launch() {
    if (this.phase() === 'plan') this.panel().nativeElement.scrollIntoView({ block: 'start' });
    else if (this.phase() !== 'paused') return;
    this.release();
    this.phase.set('flying');
    this.since = performance.now() - (1000 * this.tick()) / HZ;
    this.frame = requestAnimationFrame(this.animate);
  }

  private readonly animate = () => {
    const last = this.flight().samples.length - 1;
    const now = Math.floor(((performance.now() - this.since) * HZ) / 1000);
    if (now >= last) this.finish();
    else {
      this.tick.set(now);
      this.frame = requestAnimationFrame(this.animate);
    }
  };

  checkDialog() {
    if (this.document.querySelector('dialog[open]')) this.pause();
  }

  pause() {
    if (this.phase() !== 'flying') return;
    cancelAnimationFrame(this.frame);
    this.phase.set('paused');
  }

  finish() {
    cancelAnimationFrame(this.frame);
    const flight = this.flight();
    this.tick.set(flight.samples.length - 1);
    this.phase.set('end');
    if (flight.outcome === 'docked' && this.earned() > this.stars()[this.index()]) {
      this.stars.update((scores) => scores.map((n, i) => (i === this.index() ? this.earned() : n)));
      this.storage.set(RECORDS, this.stars().join(''));
    }
  }

  reset() {
    if (this.frame) cancelAnimationFrame(this.frame);
    if (this.phase() === 'end') this.previous.set(this.flight());
    this.release();
    this.tick.set(0);
    this.phase.set('plan');
  }
}
