import { DOCUMENT } from '@angular/common';
import { afterNextRender, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { PageHeaderComponent } from '../components/shared/page-header.component';
import { registerTranslations } from '../i18n/dictionaries';
import { LanguageService } from '../i18n/language.service';
import { PACKET_PANIC_EN } from '../i18n/pages/packet-panic.en';
import { injectStorage } from '../storage';
import { advance, incoming, newNetwork, points, ROUTERS, STAGES } from '../packet-panic/network';

registerTranslations('en', PACKET_PANIC_EN);

@Component({
  selector: 'app-packet-panic-page',
  imports: [PageHeaderComponent],
  templateUrl: './packet-panic.component.html',
  styleUrl: './packet-panic.component.css',
  host: {
    '(window:blur)': 'pause()',
    '(document:visibilitychange)': 'pause()',
    '(document:focusin)': 'checkDialog()',
  },
})
export class PacketPanicPageComponent {
  readonly i18n = inject(LanguageService);
  private readonly storage = injectStorage();
  private readonly document = inject(DOCUMENT);
  readonly stages = STAGES;
  readonly routers = ROUTERS;
  readonly rows = [80, 216, 352];
  readonly colors = ['#ffd43b', '#74c0fc', '#ff90e8'];
  readonly index = signal(0);
  readonly stage = computed(() => STAGES[this.index()]);
  readonly state = signal(newNetwork());
  readonly routes = signal([0, 1, 2]);
  readonly burst = computed(() => this.stage().bursts[this.state().round]);
  readonly next = computed(() => this.stage().bursts[this.state().round + 1]);
  readonly loads = computed(() =>
    this.burst() ? incoming(this.burst(), this.routes()) : [0, 0, 0],
  );
  readonly forecast = computed(() => advance(this.stage(), this.state(), this.routes()));
  readonly won = computed(() => this.state().delivered >= this.stage().goal);
  readonly score = computed(() => points(this.state()));
  readonly best = signal(STAGES.map(() => 0));
  readonly average = computed(() =>
    this.state().delivered ? (this.state().latency / this.state().delivered).toFixed(2) : '—',
  );
  readonly auto = signal(false);
  readonly seconds = signal(4);
  private timer?: number;

  constructor() {
    afterNextRender(() => {
      const saved = this.storage.get('packet-panic-best')?.split(',').map(Number);
      if (
        saved?.length === STAGES.length &&
        saved.every((n, i) => Number.isInteger(n) && n >= 0 && n <= 9 * STAGES[i].total)
      )
        this.best.set(saved);
    });
    inject(DestroyRef).onDestroy(() => this.pause());
  }

  route(source: number, router: number) {
    this.routes.update((routes) => routes.map((r, i) => (i === source ? router : r)));
  }

  send() {
    if (!this.burst()) return;
    this.state.set(this.forecast());
    this.seconds.set(4);
    if (!this.burst()) {
      this.pause();
      if (this.won() && this.score() > this.best()[this.index()]) {
        this.best.update((best) => best.map((n, i) => (i === this.index() ? this.score() : n)));
        this.storage.set('packet-panic-best', this.best().join(','));
      }
    }
  }

  play() {
    if (this.auto() || !this.burst()) return;
    this.auto.set(true);
    this.timer = window.setInterval(() => {
      this.seconds.update((n) => n - 1);
      if (!this.seconds()) this.send();
    }, 1000);
  }
  checkDialog() {
    if (this.document.querySelector('dialog[open]')) this.pause();
  }
  pause() {
    if (this.timer !== undefined) window.clearInterval(this.timer);
    this.timer = undefined;
    this.auto.set(false);
  }
  reset(index: number) {
    this.pause();
    this.index.set(index);
    this.state.set(newNetwork());
    this.routes.set([0, 1, 2]);
    this.seconds.set(4);
  }
}
