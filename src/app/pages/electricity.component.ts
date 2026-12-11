import {
  Component,
  computed,
  signal,
  ElementRef,
  inject,
  afterRenderEffect,
  viewChild,
  DestroyRef,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { DataStatusComponent } from '../components/shared/data-status.component';
import { GlowCardComponent } from '../components/shared/glow-card.component';
import { PageHeaderComponent } from '../components/shared/page-header.component';
import { FloatingOrbComponent } from '../components/shared/floating-orb.component';
import { registerTranslations } from '../i18n/dictionaries';
import { LanguageService } from '../i18n/language.service';
import { liveData } from '../live-data';
import { injectIsBrowser, isWaiting } from '../platform';
import { ELECTRICITY_EN } from '../i18n/pages/electricity.en';
import type { PriceSlot } from '../electricity/cheapest-run';
import { chartScale } from '../electricity/chart-scale';
import { RunPlannerComponent } from '../electricity/run-planner.component';

interface PriceEntry {
  price: number;
  startDate: string;
  endDate: string;
}

interface PriceResponse {
  prices: PriceEntry[];
}

const MINUTE_MS = 60_000;

/** Local-timezone YYYY-MM-DD key for a date (avoids UTC/local mismatches around midnight). */
function localDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// This page's English copy; the Finnish copy is fetched by the route when it's needed.
registerTranslations('en', ELECTRICITY_EN);

@Component({
  selector: 'app-electricity-page',
  imports: [
    GlowCardComponent,
    FloatingOrbComponent,
    PageHeaderComponent,
    DataStatusComponent,
    RunPlannerComponent,
  ],
  template: `
    <section class="relative min-h-screen pt-24 pb-16 px-6 md:px-12 lg:px-20">
      <!-- Decorative shapes -->
      <app-floating-orb
        class="hidden md:block absolute top-[10%] left-[15%] z-[1]"
        delay="1s"
        [size]="70"
        shape="triangle"
        color="orange"
        rotate="-8deg"
      />
      <app-floating-orb
        class="hidden md:block absolute bottom-[30%] right-[8%] z-[1]"
        delay="4s"
        [size]="50"
        shape="square"
        color="pink"
        rotate="5deg"
      />

      <div class="relative z-10 max-w-6xl mx-auto">
        <app-page-header
          titleKey="electricity.title"
          subtitleKey="electricity.subtitle"
          marker="orange"
        />

        @if (waiting()) {
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            @for (i of [1, 2, 3]; track i) {
              <app-glow-card>
                <div class="animate-pulse space-y-3">
                  <div class="h-6 bg-ink/10 w-1/2"></div>
                  <div class="h-20 bg-ink/10"></div>
                </div>
              </app-glow-card>
            }
          </div>
        } @else if (!live.value() && priceData.error()) {
          <app-glow-card>
            <p class="text-red-400">{{ i18n.t('electricity.loadError') }}</p>
            <button
              type="button"
              class="mt-4 px-3 py-1.5 text-sm font-semibold text-ink bg-bg-card border-2 border-ink shadow-brutal-sm brutal-hover brutal-press cursor-pointer"
              (click)="live.refresh()"
            >
              {{ i18n.t('common.retry') }}
            </button>
          </app-glow-card>
        } @else {
          @if (live.updated(); as updated) {
            <app-data-status
              class="mb-4"
              [updated]="updated"
              [now]="nowTick()"
              [failed]="live.failed()"
              [refreshing]="priceData.isLoading()"
              (refresh)="live.refresh()"
            />
          }
          <!-- Current Price Hero -->
          <div class="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8 animate-fade-slide-up stagger-1">
            <div class="md:col-span-2">
              <app-glow-card>
                <div class="flex items-center gap-2 mb-4">
                  <span class="text-xl" aria-hidden="true">⚡</span>
                  <h2 class="text-lg font-semibold text-text-primary">
                    {{ i18n.t('electricity.currentPrice') }}
                  </h2>
                </div>
                @if (currentPrice() !== null) {
                  <div class="flex items-baseline gap-3 mb-2">
                    <span
                      class="text-6xl md:text-7xl font-bold font-[JetBrains_Mono,monospace]"
                      [class]="priceColor(currentPrice()!)"
                    >
                      {{ currentPrice()!.toFixed(2) }}
                    </span>
                    <span class="text-2xl text-text-secondary">c/kWh</span>
                  </div>
                  <div class="text-sm text-text-secondary mb-4">
                    {{ i18n.t('electricity.vatNotice', { range: currentTimeRange() }) }}
                  </div>
                  <div class="flex items-center gap-2">
                    <span
                      class="w-3 h-3 border-2 border-ink shadow-brutal-sm"
                      [class]="priceBgColor(currentPrice()!)"
                    ></span>
                    <span class="text-sm" [class]="priceColor(currentPrice()!)">{{
                      priceLevel(currentPrice()!)
                    }}</span>
                  </div>
                } @else {
                  <p class="text-text-secondary">{{ i18n.t('electricity.noCurrentPrice') }}</p>
                }
              </app-glow-card>
            </div>
            <div>
              <app-glow-card>
                <div class="flex items-center gap-2 mb-4">
                  <span class="text-xl" aria-hidden="true">📊</span>
                  <h2 class="text-lg font-semibold text-text-primary">
                    {{ i18n.t('electricity.todayStats') }}
                  </h2>
                </div>
                @if (todayStats(); as stats) {
                  <div class="space-y-4">
                    <div class="flex justify-between items-center">
                      <span class="text-sm text-text-secondary">{{
                        i18n.t('electricity.average')
                      }}</span>
                      <span class="text-sm font-semibold" [class]="priceColor(stats.avg)"
                        >{{ stats.avg.toFixed(2) }} c/kWh</span
                      >
                    </div>
                    <div class="flex justify-between items-center">
                      <span class="text-sm text-text-secondary">{{
                        i18n.t('electricity.lowest')
                      }}</span>
                      <span class="text-sm font-semibold text-data-green"
                        >{{ stats.min.toFixed(2) }} c/kWh</span
                      >
                    </div>
                    <div class="flex justify-between items-center">
                      <span class="text-sm text-text-secondary">{{
                        i18n.t('electricity.highest')
                      }}</span>
                      <span class="text-sm font-semibold text-red-400"
                        >{{ stats.max.toFixed(2) }} c/kWh</span
                      >
                    </div>
                    <hr class="border-t-2 border-ink" />
                    <div class="flex justify-between items-center">
                      <span class="text-sm text-text-secondary">{{
                        i18n.t('electricity.cheapestSlot')
                      }}</span>
                      <span class="text-sm font-medium text-data-green">{{
                        stats.cheapestSlot
                      }}</span>
                    </div>
                    <div class="flex justify-between items-center">
                      <span class="text-sm text-text-secondary">{{
                        i18n.t('electricity.priciestSlot')
                      }}</span>
                      <span class="text-sm font-medium text-red-400">{{ stats.priciestSlot }}</span>
                    </div>
                  </div>
                } @else {
                  <p class="text-sm text-text-secondary">{{ i18n.t('electricity.noDataToday') }}</p>
                }
              </app-glow-card>
            </div>
          </div>

          <!-- Best time to run an appliance -->
          <div class="mb-8 animate-fade-slide-up stagger-2">
            <app-glow-card>
              <app-run-planner [slots]="priceSlots()" [now]="nowTick()" />
            </app-glow-card>
          </div>

          <!-- 24h Price Chart -->
          <div class="mb-8 animate-fade-slide-up stagger-2">
            <app-glow-card>
              <div class="flex items-center gap-2 mb-4">
                <span class="text-xl" aria-hidden="true">📈</span>
                <h2 class="text-lg font-semibold text-text-primary">
                  {{ i18n.t('electricity.priceChart') }}
                </h2>
              </div>
              <div class="flex">
                <!-- Y-axis (outside scroll container) -->
                <div class="relative h-48 w-9 shrink-0 mt-8" data-testid="chart-y-axis">
                  @for (tick of yAxisTicks(); track tick.value) {
                    <span
                      class="absolute right-1.5 translate-y-1/2 text-[9px] text-text-secondary leading-none text-right font-mono"
                      [class.font-bold]="tick.value === 0 && scale().min < 0"
                      [style.bottom.%]="tick.pct"
                      >{{ tick.value }}</span
                    >
                  }
                </div>
                <!-- Scrollable chart -->
                <div
                  class="overflow-x-auto flex-1 min-w-0 -mr-4 pr-4"
                  tabindex="0"
                  role="region"
                  [attr.aria-label]="i18n.t('electricity.priceChartRegion')"
                  #chartScroller
                  (click)="activeBarIdx.set(null)"
                >
                  <div [style.min-width.px]="chartBars().length * 10" class="pt-8">
                    <div class="relative flex gap-0.5 h-48">
                      @if (scale().min < 0) {
                        <!-- Zero, with negative prices hanging below it. -->
                        <div
                          class="absolute inset-x-0 border-t-2 border-ink pointer-events-none z-10"
                          [style.bottom.%]="scale().zeroPct"
                          aria-hidden="true"
                          data-testid="chart-zero-line"
                        ></div>
                      }
                      @for (bar of chartBars(); track bar.start; let i = $index) {
                        <button
                          type="button"
                          class="flex-1 h-full group relative cursor-pointer"
                          (click)="onBarClick($event, i)"
                          [attr.data-current]="bar.isCurrent || null"
                          [attr.aria-label]="bar.label + ': ' + bar.price.toFixed(2) + ' c/kWh'"
                          [attr.aria-pressed]="activeBarIdx() === i"
                        >
                          <div
                            class="absolute bottom-full mb-1 bg-bg-card border-2 border-ink shadow-brutal-sm px-2 py-1 text-xs text-text-primary whitespace-nowrap z-20 pointer-events-none transition-opacity opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
                            [style.opacity]="activeBarIdx() === i ? 1 : null"
                          >
                            {{ bar.label }}: {{ bar.price.toFixed(2) }} c/kWh
                          </div>
                          <div
                            class="absolute inset-x-0 transition-all duration-300"
                            [class]="
                              bar.isCurrent
                                ? 'bg-accent-primary border-2 border-ink'
                                : bar.colorClass
                            "
                            [style.bottom.%]="bar.bottomPct"
                            [style.height.%]="bar.heightPct"
                            data-testid="chart-bar"
                          ></div>
                        </button>
                      }
                    </div>
                    <!-- The planner's cheapest run -->
                    <div class="flex gap-0.5 h-1.5 mt-1" aria-hidden="true">
                      @for (bar of chartBars(); track bar.start) {
                        <div
                          class="flex-1"
                          [class.bg-ink]="bar.inRun"
                          [attr.data-run]="bar.inRun || null"
                        ></div>
                      }
                    </div>
                    <!-- X-axis labels -->
                    <div class="flex mt-1">
                      @for (bar of chartBars(); track bar.start; let i = $index) {
                        @if (i % 12 === 0) {
                          <div
                            class="text-[9px] text-text-secondary"
                            [class.font-bold]="bar.startsDay"
                            [style.width.%]="(12 / chartBars().length) * 100"
                          >
                            {{ bar.axisLabel }}
                          </div>
                        }
                      }
                    </div>
                  </div>
                </div>
              </div>
              <!-- Legend -->
              <div
                class="flex flex-wrap items-center gap-x-4 gap-y-2 mt-4 text-xs text-text-secondary"
              >
                <span class="flex items-center gap-1"
                  ><span class="w-3 h-2 border-2 border-ink bg-pop-sky"></span> &lt; 0 c/kWh</span
                >
                <span class="flex items-center gap-1"
                  ><span class="w-3 h-2 border-2 border-ink bg-pop-lime"></span> 0–5 c/kWh</span
                >
                <span class="flex items-center gap-1"
                  ><span class="w-3 h-2 border-2 border-ink bg-pop-yellow"></span> 5–10 c/kWh</span
                >
                <span class="flex items-center gap-1"
                  ><span class="w-3 h-2 border-2 border-ink bg-red-400"></span> &gt; 10 c/kWh</span
                >
                <span class="flex items-center gap-1"
                  ><span class="w-3 h-2 border-2 border-ink bg-accent-primary"></span>
                  {{ i18n.t('electricity.currentLegend') }}</span
                >
                @if (bestRun()) {
                  <span class="flex items-center gap-1"
                    ><span class="w-3 h-1.5 bg-ink"></span>
                    {{ i18n.t('electricity.runLegend') }}</span
                  >
                }
              </div>
            </app-glow-card>
          </div>

          <!-- Price Table -->
          <div class="animate-fade-slide-up stagger-3">
            <app-glow-card>
              <div class="flex items-center gap-2 mb-4">
                <span class="text-xl" aria-hidden="true">📋</span>
                <h2 class="text-lg font-semibold text-text-primary">
                  {{ i18n.t('electricity.allPrices') }}
                </h2>
              </div>
              <div
                class="overflow-x-auto -mx-4 px-4"
                tabindex="0"
                role="region"
                [attr.aria-label]="i18n.t('electricity.allPricesRegion')"
              >
                <table class="w-full text-sm">
                  <thead>
                    <tr class="text-text-secondary border-b-2 border-ink">
                      <th class="text-left py-2 pr-4">{{ i18n.t('electricity.time') }}</th>
                      <th class="text-right py-2 pr-4">{{ i18n.t('electricity.price') }}</th>
                      <th class="text-left py-2 hidden md:table-cell">
                        {{ i18n.t('electricity.level') }}
                      </th>
                      <th class="text-left py-2">{{ i18n.t('electricity.bar') }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (row of priceTable(); track row.start) {
                      @if (row.dayLabel) {
                        <tr class="border-b-2 border-ink bg-pop-yellow/40">
                          <th
                            colspan="4"
                            scope="colgroup"
                            class="text-left py-2 font-semibold text-text-primary"
                          >
                            {{ row.dayLabel }}
                          </th>
                        </tr>
                      }
                      <tr
                        class="border-b-2 border-ink transition-colors"
                        [class]="row.isCurrent ? 'bg-bg-card-hover' : 'hover:bg-bg-card-hover'"
                      >
                        <td class="py-2 pr-4 font-mono text-text-primary">
                          {{ row.hour }}
                          @if (row.isCurrent) {
                            <span class="ml-1 text-[10px] text-accent-light font-sans">{{
                              i18n.t('electricity.now')
                            }}</span>
                          }
                        </td>
                        <td
                          class="py-2 pr-4 text-right font-mono font-semibold"
                          [class]="priceColor(row.price)"
                        >
                          {{ row.price.toFixed(2) }}
                        </td>
                        <td class="py-2 hidden md:table-cell text-text-secondary">
                          {{ priceLevel(row.price) }}
                        </td>
                        <td class="py-2">
                          <div
                            class="relative w-full h-3 bg-bg-card border-2 border-ink overflow-hidden"
                          >
                            <div
                              class="absolute inset-y-0 transition-all"
                              [class]="priceBgColor(row.price)"
                              [style.left.%]="row.bar.bottomPct"
                              [style.width.%]="row.bar.heightPct"
                              data-testid="table-bar"
                            ></div>
                          </div>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </app-glow-card>
          </div>
        }

        <!-- Attribution -->
        <div class="mt-6 text-center">
          <a
            href="https://porssisahko.net"
            target="_blank"
            rel="noopener noreferrer"
            class="text-xs text-text-secondary hover:text-accent-light underline underline-offset-2 transition-colors"
          >
            {{ i18n.t('electricity.attribution') }}
          </a>
        </div>
      </div>
    </section>
  `,
})
export class ElectricityPageComponent {
  protected readonly i18n = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly chartScroller = viewChild<ElementRef<HTMLElement>>('chartScroller');
  private readonly planner = viewChild(RunPlannerComponent);
  /** The planner's cheapest window, marked under the chart. */
  protected readonly bestRun = computed(() => this.planner()?.window()?.best ?? null);
  activeBarIdx = signal<number | null>(null);

  /**
   * The time, ticking on each wall-clock minute, so the current price changes as its slot
   * (which starts on a whole minute) does, not up to a minute after.
   */
  protected readonly nowTick = signal(Date.now());

  constructor() {
    if (this.isBrowser) this.startClock();

    // Centre the current price once; after that the visitor's scroll position is left alone.
    let centred = false;
    afterRenderEffect(() => {
      const bars = this.chartBars();
      const scroller = this.chartScroller()?.nativeElement;
      if (centred || !scroller || !bars.some((b) => b.isCurrent)) return;
      const currentBar = scroller.querySelector('[data-current]') as HTMLElement | null;
      if (currentBar) {
        const scrollLeft =
          currentBar.offsetLeft - scroller.clientWidth / 2 + currentBar.offsetWidth / 2;
        scroller.scrollTo({ left: scrollLeft, behavior: 'instant' });
        centred = true;
      }
    });
  }

  private readonly isBrowser = injectIsBrowser();
  private readonly document = inject(DOCUMENT);

  /**
   * Ticks at the start of each minute and resyncs whenever the tab is shown again, since a
   * hidden tab's timers are slowed down.
   */
  private startClock(): void {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = () => {
      clearTimeout(timer);
      const now = Date.now();
      this.nowTick.set(now);
      // A few ms past the minute, so the tick never lands just before it.
      timer = setTimeout(tick, MINUTE_MS - (now % MINUTE_MS) + 20);
    };
    const onVisible = () => {
      if (this.document.visibilityState === 'visible') tick();
    };
    tick();
    this.document.addEventListener('visibilitychange', onVisible);
    this.destroyRef.onDestroy(() => {
      clearTimeout(timer);
      this.document.removeEventListener('visibilitychange', onVisible);
    });
  }

  priceData = httpResource<PriceResponse>(() =>
    this.isBrowser
      ? { url: `${environment.workerUrl}/v2/latest-prices.json`, timeout: 10_000 }
      : undefined,
  );

  /**
   * The prices on screen, kept while a refresh fails. New prices come once an hour, or every
   * 10 minutes while they don't cover now or, from early afternoon, tomorrow, which is when
   * the next day's prices are published.
   */
  protected readonly live = liveData(this.priceData, {
    maxAge: 60 * MINUTE_MS,
    retryAfter: 10 * MINUTE_MS,
    outdated: () => this.missingPrices(),
  });

  protected readonly waiting = computed(() => !this.live.value() && isWaiting(this.priceData));

  private sortedPrices = computed(() => {
    const data = this.live.value();
    if (!data?.prices?.length) return [];
    return [...data.prices].sort(
      (a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime(),
    );
  });

  /** The prices as whole-minute slots: the API ends each one at hh:mm:59.999. */
  protected readonly priceSlots = computed<PriceSlot[]>(() =>
    this.sortedPrices().map((p) => ({
      start: new Date(p.startDate).getTime(),
      end: Math.ceil(new Date(p.endDate).getTime() / 60_000) * 60_000,
      price: p.price,
    })),
  );

  private currentIdx = computed(() => {
    const prices = this.sortedPrices();
    const now = this.nowTick();
    return prices.findIndex((p) => {
      const start = new Date(p.startDate).getTime();
      const end = new Date(p.endDate).getTime();
      return now >= start && now < end;
    });
  });

  currentPrice = computed(() => {
    const idx = this.currentIdx();
    const prices = this.sortedPrices();
    return idx >= 0 ? prices[idx].price : null;
  });

  currentTimeRange = computed(() => {
    const idx = this.currentIdx();
    const prices = this.sortedPrices();
    if (idx < 0 || !prices[idx]) return '';
    return this.timeRange(prices[idx], ' – ');
  });

  todayStats = computed(() => {
    const prices = this.sortedPrices();
    if (!prices.length) return null;
    const today = localDateKey(new Date(this.nowTick()));
    const todayPrices = prices.filter((p) => localDateKey(new Date(p.startDate)) === today);
    if (!todayPrices.length) return null;

    const vals = todayPrices.map((p) => p.price);
    const avg = vals.reduce((s, v) => s + v, 0) / vals.length;
    const minVal = Math.min(...vals);
    const maxVal = Math.max(...vals);
    const cheapest = todayPrices.find((p) => p.price === minVal)!;
    const priciest = todayPrices.find((p) => p.price === maxVal)!;

    return {
      avg,
      min: minVal,
      max: maxVal,
      cheapestSlot: this.timeRange(cheapest),
      priciestSlot: this.timeRange(priciest),
    };
  });

  /** The chart's value range, with zero placed between its lowest and highest price. */
  protected readonly scale = computed(() => chartScale(this.sortedPrices().map((p) => p.price)));

  yAxisTicks = computed(() => this.scale().ticks);

  chartBars = computed(() => {
    const prices = this.sortedPrices();
    if (!prices.length) return [];
    const curIdx = this.currentIdx();
    const scale = this.scale();
    const run = this.bestRun();

    return prices.map((p, i) => {
      const start = new Date(p.startDate);
      const time = this.formatTime(start);
      const startsDay =
        i === 0 || localDateKey(new Date(prices[i - 1].startDate)) !== localDateKey(start);
      return {
        start: p.startDate,
        label: `${this.shortDate(start)} ${time}`,
        axisLabel: startsDay ? this.shortDate(start) : time,
        startsDay,
        price: p.price,
        ...scale.bar(p.price),
        isCurrent: i === curIdx,
        inRun: !!run && new Date(p.endDate).getTime() > run.start && start.getTime() < run.end,
        colorClass: this.priceBgColor(p.price),
      };
    });
  });

  priceTable = computed(() => {
    const prices = this.sortedPrices();
    if (!prices.length) return [];
    const curIdx = this.currentIdx();
    // The chart's scale, on its side: negative prices reach left of zero, positive ones right.
    const scale = this.scale();

    return prices.map((p, i) => {
      const day = localDateKey(new Date(p.startDate));
      const newDay = i === 0 || localDateKey(new Date(prices[i - 1].startDate)) !== day;
      return {
        start: p.startDate,
        dayLabel: newDay ? this.dayLabel(new Date(p.startDate)) : null,
        hour: this.timeRange(p),
        price: p.price,
        isCurrent: i === curIdx,
        bar: scale.bar(p.price),
      };
    });
  });

  priceColor(price: number): string {
    if (price < 0) return 'text-data-blue';
    if (price < 5) return 'text-data-green';
    if (price < 10) return 'text-data-orange';
    return 'text-red-400';
  }

  priceBgColor(price: number): string {
    if (price < 0) return 'bg-pop-sky';
    if (price < 5) return 'bg-pop-lime';
    if (price < 10) return 'bg-pop-yellow';
    return 'bg-red-400';
  }

  onBarClick(event: Event, i: number) {
    event.stopPropagation();
    this.activeBarIdx.set(this.activeBarIdx() === i ? null : i);
  }

  priceLevel(price: number): string {
    if (price < 0) return this.i18n.t('electricity.negative');
    if (price < 2) return this.i18n.t('electricity.veryCheap');
    if (price < 5) return this.i18n.t('electricity.cheap');
    if (price < 10) return this.i18n.t('electricity.moderate');
    if (price < 15) return this.i18n.t('electricity.expensive');
    return this.i18n.t('electricity.veryExpensive');
  }

  private formatTime(date: Date): string {
    return date.toLocaleTimeString(this.i18n.locale(), { hour: '2-digit', minute: '2-digit' });
  }

  /** "13:00–13:15": the API ends each slot at hh:mm:59.999, so round the end up to the minute. */
  private timeRange(p: PriceEntry, separator = '–'): string {
    const end = new Date(Math.ceil(new Date(p.endDate).getTime() / 60_000) * 60_000);
    return `${this.formatTime(new Date(p.startDate))}${separator}${this.formatTime(end)}`;
  }

  private shortDate(date: Date): string {
    return date.toLocaleDateString(this.i18n.locale(), {
      weekday: 'short',
      day: 'numeric',
      month: 'numeric',
    });
  }

  /**
   * The prices don't cover the current time, or it is afternoon and tomorrow's prices, which
   * are published around 14:00 Finnish time, haven't arrived yet.
   */
  private missingPrices(): boolean {
    if (this.currentIdx() < 0) return true;
    const now = new Date();
    if (now.getHours() < 14) return false;
    const tomorrow = localDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
    return !this.sortedPrices().some((p) => localDateKey(new Date(p.startDate)) === tomorrow);
  }

  /** Today, Tomorrow, or the date for any other day. */
  private dayLabel(date: Date): string {
    const now = new Date(this.nowTick());
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const key = localDateKey(date);
    if (key === localDateKey(now)) return this.i18n.t('common.today');
    if (key === localDateKey(tomorrow)) return this.i18n.t('electricity.tomorrow');
    return date.toLocaleDateString(this.i18n.locale(), {
      weekday: 'long',
      day: 'numeric',
      month: 'numeric',
    });
  }
}
