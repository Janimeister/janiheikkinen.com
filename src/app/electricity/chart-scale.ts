/** The shortest a bar is drawn, in % of the chart, so a price of zero still shows as a line. */
export const MIN_BAR_PCT = 1;

export interface ChartTick {
  value: number;
  /** How far up the chart it sits, in %. */
  pct: number;
}

export interface ChartScale {
  min: number;
  max: number;
  /** Where zero sits, in % from the bottom: 0 when no price is negative. */
  zeroPct: number;
  /** Round values from the top of the chart to the bottom, zero always among them. */
  ticks: ChartTick[];
  /** Where a price's bar starts and how tall it is, in % from the bottom. */
  bar(price: number): { bottomPct: number; heightPct: number };
}

/** 1, 2, 2.5 or 5 times a power of ten: the smallest such step that is at least `raw`. */
function niceStep(raw: number): number {
  const power = 10 ** Math.floor(Math.log10(raw));
  const fraction = raw / power;
  const nice =
    fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10;
  return nice * power;
}

/**
 * A vertical scale for the price chart that covers every price, negative ones included: zero
 * sits between the lowest and highest price, bars of positive prices rise from it and bars of
 * negative prices hang below it, each as tall as its price. Some four steps of round values
 * span the range.
 */
export function chartScale(prices: readonly number[]): ChartScale {
  const low = Math.min(0, ...prices.filter(Number.isFinite));
  let high = Math.max(0, ...prices.filter(Number.isFinite));
  if (high === low) high = 1;

  const step = niceStep((high - low) / 4);
  const round = (value: number) => +value.toFixed(6);
  const min = round(Math.floor(low / step) * step);
  const max = round(Math.ceil(high / step) * step);
  const range = max - min;
  const pctOf = (value: number) => ((value - min) / range) * 100;
  const zeroPct = pctOf(0);

  const ticks: ChartTick[] = [];
  for (let i = Math.round((max - min) / step); i >= 0; i--) {
    const value = round(min + i * step);
    ticks.push({ value, pct: pctOf(value) });
  }

  return {
    min,
    max,
    zeroPct,
    ticks,
    bar(price) {
      const heightPct = Math.max(MIN_BAR_PCT, (Math.abs(price) / range) * 100);
      // A zero price at the very top of an all-negative chart hangs from it, still visible.
      if (price >= 0) return { bottomPct: Math.min(zeroPct, 100 - heightPct), heightPct };
      const bottomPct = Math.max(0, zeroPct - heightPct);
      return { bottomPct, heightPct: zeroPct - bottomPct };
    },
  };
}
