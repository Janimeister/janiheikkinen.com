import { describe, expect, it } from 'vitest';
import { chartScale, MIN_BAR_PCT } from './chart-scale';

describe('chartScale', () => {
  it('starts all-positive prices at zero with round ticks', () => {
    const scale = chartScale([2, 11.5, 23]);
    expect(scale.min).toBe(0);
    expect(scale.max).toBe(30);
    expect(scale.zeroPct).toBe(0);
    expect(scale.ticks.map((t) => t.value)).toEqual([30, 20, 10, 0]);
    expect(scale.bar(23).bottomPct).toBe(0);
    expect(scale.bar(23).heightPct).toBeCloseTo(76.67, 1);
  });

  it('places zero between mixed prices and hangs negative bars below it', () => {
    const scale = chartScale([-12, -1, 0, 8]);
    expect(scale.min).toBe(-15);
    expect(scale.max).toBe(10);
    expect(scale.zeroPct).toBe(60);
    expect(scale.ticks.map((t) => t.value)).toContain(0);
    expect(scale.ticks.find((t) => t.value === 0)!.pct).toBe(60);

    const deep = scale.bar(-12);
    const shallow = scale.bar(-1);
    const zero = scale.bar(0);
    // Each bar is as tall as its price, so -12, -1 and 0 no longer look the same.
    expect(deep).toEqual({ bottomPct: 12, heightPct: 48 });
    expect(shallow).toEqual({ bottomPct: 56, heightPct: 4 });
    expect(zero).toEqual({ bottomPct: 60, heightPct: MIN_BAR_PCT });
    expect(scale.bar(8)).toEqual({ bottomPct: 60, heightPct: 32 });
  });

  it('puts zero at the top when every price is negative', () => {
    const scale = chartScale([-12, -1, -6]);
    expect(scale.max).toBe(0);
    expect(scale.zeroPct).toBe(100);
    expect(scale.bar(-12).bottomPct + scale.bar(-12).heightPct).toBe(100);
    expect(scale.bar(-1).heightPct).toBeLessThan(scale.bar(-12).heightPct);
    expect(scale.bar(0)).toEqual({ bottomPct: 100 - MIN_BAR_PCT, heightPct: MIN_BAR_PCT });
  });

  it('draws all-zero prices as thin lines on a 0–1 scale', () => {
    const scale = chartScale([0, 0, 0]);
    expect(scale.min).toBe(0);
    expect(scale.max).toBe(1);
    expect(scale.bar(0)).toEqual({ bottomPct: 0, heightPct: MIN_BAR_PCT });
  });

  it('copes with no prices at all', () => {
    const scale = chartScale([]);
    expect(scale.ticks.length).toBeGreaterThan(1);
    expect(scale.zeroPct).toBe(0);
  });
});
