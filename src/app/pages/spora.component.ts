import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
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
import { SPORA_EN } from '../i18n/pages/spora.en';
import { injectStorage } from '../storage';
import { networkView, NetworkComponent } from '../spora/network.component';
import { readRecording, recording } from '../spora/recording';
import {
  adjacent,
  CAPACITY,
  challenge,
  DIRECTIONS,
  END,
  helsinkiDay,
  HZ,
  LOOPS,
  Simulation,
  STOPS,
  type Route,
} from '../spora/simulation';

registerTranslations('en', SPORA_EN);
const SAVE = 'spora-daily';
const BEST = 'spora-best';
type Phase = 'ready' | 'running' | 'paused' | 'results';

@Component({
  selector: 'app-spora-page',
  imports: [NetworkComponent, PageHeaderComponent],
  templateUrl: './spora.component.html',
  styleUrl: './spora.component.css',
  host: {
    '(window:keydown)': 'key($event)',
    '(document:visibilitychange)': 'pause()',
    '(window:blur)': 'pause()',
    '(document:focusin)': 'checkDialog()',
  },
})
export class SporaPageComponent {
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  readonly i18n = inject(LanguageService);
  private readonly document = inject(DOCUMENT);
  private readonly storage = injectStorage();
  readonly stops = STOPS;
  readonly tips = [
    { title: 'spora.tip1', text: 'spora.how1' },
    { title: 'spora.tip2', text: 'spora.how2' },
    { title: 'spora.tip3', text: 'spora.how3' },
  ] as const;
  readonly loops = LOOPS;
  readonly capacity = CAPACITY;
  readonly phase = signal<Phase>('ready');
  readonly watching = signal(false);
  readonly shared = signal(false);
  readonly best = signal(0);
  readonly sound = signal(false);
  readonly shareText = signal('');
  readonly copied = signal(false);
  readonly rewindTo = signal<number | null>(null);
  // A fixed initial board keeps prerender and hydration identical across midnight.
  readonly game = signal(new Simulation(challenge('2026-01-01')), { equal: () => false });
  readonly ready = signal(false);
  readonly playing = computed(() => !this.watching() && this.phase() !== 'results');
  readonly board = computed(() =>
    networkView(this.game(), this.playing(), this.phase() === 'paused' || !this.ready()),
  );
  readonly time = computed(() => Math.ceil((END - this.game().tick) / HZ));
  readonly rush = computed(() => this.game().tick >= END / 2);
  readonly options = computed(() => {
    const game = this.game();
    return DIRECTIONS.flatMap((direction) => {
      const to = game.origin + direction.delta;
      if (!adjacent(game.origin, to)) return [];
      const option = game.option(to);
      return [
        {
          ...direction,
          to,
          ...option,
          late: option.trip.end > END,
          seconds: Math.ceil(option.wait / HZ),
        },
      ];
    });
  });
  readonly history = computed(() => {
    const game = this.game();
    return this.phase() === 'results' && !this.watching()
      ? [...game.history, game.route]
      : game.history;
  });
  readonly departures = computed(() => {
    const game = this.game();
    return game.history
      .flatMap((route, index) => {
        const tram = game.trams[index];
        const trip = tram.trip ?? route[tram.next];
        return trip
          ? [
              {
                line: index + 1,
                trip,
                seconds: Math.max(0, Math.ceil((trip.start - game.tick) / HZ)),
              },
            ]
          : [];
      })
      .sort((a, b) => a.trip.start - b.trip.start)
      .slice(0, 3);
  });
  private frame = 0;
  private since = 0;
  private audio?: AudioContext;

  constructor() {
    afterNextRender(() => {
      const replay = readRecording(location.hash.slice(1));
      if (replay) {
        this.shared.set(true);
        this.watching.set(true);
        this.game.set(new Simulation(replay.night, replay.history));
      } else this.loadDaily();
      this.ready.set(true);
    });
    inject(DestroyRef).onDestroy(() => {
      if (this.frame) cancelAnimationFrame(this.frame);
      void this.audio?.close();
    });
  }

  private loadDaily() {
    const day = helsinkiDay(new Date());
    const saved = readRecording(this.storage.get(SAVE));
    const history = saved?.night.day === day ? saved.history : [];
    const night = challenge(day);
    const best = this.storage.get(BEST)?.split('/');
    this.best.set(
      best?.[0] === day && Number.isInteger(+best[1]) && +best[1] <= night.total
        ? Math.max(0, +best[1])
        : 0,
    );
    if (history.length === LOOPS) {
      // A completed daily board opens on its results, with all routes available to edit.
      this.watching.set(true);
      const completed = new Simulation(night, history);
      completed.finish();
      this.game.set(completed);
      this.phase.set('results');
    } else this.game.set(new Simulation(night, history));
  }

  choose(to: number) {
    if (!this.ready() || !this.playing() || this.phase() === 'paused') return;
    const game = this.game();
    if (!adjacent(game.origin, to) || game.option(to).trip.end > END) return;
    game.choose(to);
    this.game.set(game);
    if (this.phase() === 'ready') this.run();
  }

  clearTurn() {
    const game = this.game();
    game.queued = null;
    this.game.set(game);
  }

  run() {
    if (this.phase() === 'ready') {
      this.panel().nativeElement.scrollIntoView({ block: 'start' });
    }
    this.phase.set('running');
    this.since = performance.now();
    this.frame = requestAnimationFrame(this.animate);
  }

  private readonly animate = () => {
    const game = this.game();
    const before = game.delivered;
    const now = performance.now();
    const steps = Math.floor(((now - this.since) * HZ) / 1000);
    if (steps > 0) {
      this.since += (steps * 1000) / HZ;
      for (let i = 0; i < steps && game.tick < END; i++) game.step();
      this.game.set(game);
      if (game.delivered > before) this.bell();
    }
    if (game.tick === END) this.finish();
    else this.frame = requestAnimationFrame(this.animate);
  };

  checkDialog() {
    if (this.document.querySelector('dialog[open]')) this.pause();
  }

  pause() {
    if (this.phase() !== 'running') return;
    cancelAnimationFrame(this.frame);
    this.phase.set('paused');
  }

  toggle() {
    if (this.phase() === 'running') this.pause();
    else if (this.phase() === 'paused' || (this.watching() && this.phase() === 'ready')) this.run();
  }

  key(event: KeyboardEvent) {
    if (
      event.defaultPrevented ||
      event.altKey ||
      event.metaKey ||
      event.ctrlKey ||
      this.document.querySelector('dialog[open]') ||
      (event.target instanceof Element &&
        event.target.closest('input,textarea,select,[contenteditable]'))
    )
      return;
    if (event.key.toLowerCase() === 'p' && !event.repeat) {
      this.toggle();
      return;
    }
    const turn = this.options().find((o) => o.key === event.key);
    if (!turn || !this.playing() || this.phase() === 'paused') return;
    event.preventDefault();
    if (!event.repeat) this.choose(turn.to);
  }

  finish() {
    cancelAnimationFrame(this.frame);
    const game = this.game();
    game.finish();
    this.game.set(game);
    if (!this.watching() && !game.route.length) {
      this.reset(game.history);
      return;
    }
    this.phase.set('results');
    if (!this.watching()) {
      this.save(this.history());
      this.best.update((best) => Math.max(best, game.delivered));
      this.storage.set(BEST, game.night.day + '/' + this.best());
    }
  }

  private save(routes: Route[]) {
    if (routes.length) this.storage.set(SAVE, recording(this.game().night.day, routes));
    else this.storage.remove(SAVE);
  }

  reset(routes: Route[]) {
    this.pause();
    this.game.set(new Simulation(this.game().night, routes));
    this.phase.set('ready');
    this.shareText.set('');
    this.copied.set(false);
    this.rewindTo.set(null);
  }

  rewind(index: number) {
    const routes = this.history().slice(0, index);
    this.save(routes);
    this.watching.set(false);
    this.reset(routes);
  }

  next() {
    const routes = this.history();
    this.watching.set(false);
    this.reset(routes);
  }

  replay() {
    this.reset(this.history());
    this.watching.set(true);
    this.run();
  }

  async share() {
    const game = this.game();
    const text =
      '🚋 SPORA · ' +
      game.night.day +
      ' · ' +
      game.delivered +
      '/' +
      game.night.total +
      '\n' +
      location.origin +
      location.pathname +
      '#' +
      recording(game.night.day, this.history());
    this.shareText.set(text);
    try {
      await navigator.clipboard.writeText(text);
      this.copied.set(true);
    } catch {
      /* The selectable result remains available when the clipboard is blocked. */
    }
  }

  toggleSound() {
    if (!this.audio && typeof AudioContext !== 'undefined') this.audio = new AudioContext();
    this.sound.set(!!this.audio && !this.sound());
    if (this.sound()) {
      void this.audio?.resume();
      this.bell();
    }
  }

  private bell() {
    const ctx = this.audio;
    if (!this.sound() || !ctx) return;
    for (const frequency of [880, 1320]) {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
      oscillator.connect(gain).connect(ctx.destination);
      oscillator.start();
      oscillator.stop(ctx.currentTime + 0.6);
    }
  }
}
