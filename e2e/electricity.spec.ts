import type { Page } from '@playwright/test';
import { API, expect, failApi, freezeClock, respondWith, test } from './api-mocks';
import { ELECTRICITY, FIXED_NOW, TIME_ZONE } from './fixtures/api-data';
import { expectAttribution, expectBackLink } from './helpers';

// The fixture's day is 12 October 2026 in Helsinki, where the clock is frozen at 13:05.
test.use({ timezoneId: TIME_ZONE });

test.describe('Electricity Page', () => {
  test.beforeEach(async ({ page }) => {
    await freezeClock(page);
  });

  test('has heading, back link and attribution', async ({ page }) => {
    await page.goto('/electricity');
    await expect(page.locator('h1')).toContainText('Electricity Prices');
    await expectBackLink(page);
    await expectAttribution(page, 'https://porssisahko.net');
  });

  test('shows the price for the current quarter hour', async ({ page }) => {
    await page.goto('/electricity');
    const current = page
      .locator('app-glow-card')
      .filter({ has: page.getByRole('heading', { name: 'Current Price' }) });
    await expect(current).toContainText(/13\.00\s*c\/kWh/);
    await expect(current).toContainText('Valid 13:00 – 13:15');
  });

  test("summarises today's prices", async ({ page }) => {
    await page.goto('/electricity');
    const stats = page
      .locator('app-glow-card')
      .filter({ has: page.getByRole('heading', { name: 'Today Stats' }) });
    await expect(stats).toContainText(/Average\s*11\.50 c\/kWh/);
    await expect(stats).toContainText(/Lowest\s*0\.00 c\/kWh/);
    await expect(stats).toContainText(/Highest\s*23\.00 c\/kWh/);
    await expect(stats).toContainText(/Cheapest 15 min\s*00:00–00:15/);
    await expect(stats).toContainText(/Priciest 15 min\s*23:00–23:15/);
  });

  test('lists every quarter hour in time order, even though the API sends newest first', async ({
    page,
  }) => {
    await page.goto('/electricity');
    const table = page.getByRole('region', { name: 'Table of all prices' });
    const rows = table.locator('tbody tr').filter({ hasNot: page.locator('th') });
    await expect(rows).toHaveCount(96);
    await expect(rows.first()).toContainText('00:00');
    await expect(rows.last()).toContainText('23:45');
  });

  test('says so when there is no price for the current time', async ({ page }) => {
    await respondWith(page, 'electricity', { prices: [] });
    await page.goto('/electricity');
    await expect(page.getByText('No current price available')).toBeVisible();
    await expect(page.getByText('No data for today')).toBeVisible();
  });

  test('shows an error card when prices fail to load', async ({ page }) => {
    await failApi(page, 'electricity');
    await page.goto('/electricity');
    await expect(page.locator('p.text-red-400')).toHaveText(
      'Could not load electricity price data. Please try again later.',
    );
  });
});

/** A day of 15-minute prices from `day` (Helsinki), the `quarter`th of the day costing `price(quarter)`. */
function dayOfPrices(day: string, price: (quarter: number) => number) {
  return {
    prices: Array.from({ length: 96 }, (_, i) => {
      const start = Date.parse(`${day}T00:00:00+03:00`) + i * 15 * 60_000;
      return {
        price: price(i),
        startDate: new Date(start).toISOString(),
        endDate: new Date(start + 15 * 60_000 - 1).toISOString(),
      };
    }).reverse(),
  };
}

const currentCard = (page: Page) =>
  page
    .locator('app-glow-card')
    .filter({ has: page.getByRole('heading', { name: 'Current Price' }) });

test.describe('Electricity Page in a tab that stays open', () => {
  test('moves the current price on the quarter hour, not up to a minute late', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-10-12T13:14:30+03:00') });
    // Every quarter hour costs a different price: 13:00 is the 52nd of the day, 13:15 the 53rd.
    await respondWith(
      page,
      'electricity',
      dayOfPrices('2026-10-12', (quarter) => quarter),
    );
    await page.goto('/electricity');
    await expect(currentCard(page)).toContainText('Valid 13:00 – 13:15');
    await expect(currentCard(page)).toContainText(/52\.00\s*c\/kWh/);
    // A clock that ticked a minute after the page opened would only move on at 13:15:30.
    await page.clock.pauseAt(new Date('2026-10-12T13:14:55+03:00'));
    await page.clock.runFor(25_000);
    await expect(currentCard(page)).toContainText('Valid 13:15 – 13:30');
    await expect(currentCard(page)).toContainText(/53\.00\s*c\/kWh/);
  });

  test('fetches new prices, and keeps the last ones when a refresh fails', async ({ page }) => {
    await page.clock.install({ time: FIXED_NOW });
    const responses = [
      ELECTRICITY,
      dayOfPrices('2026-10-13', (quarter) => 30 + Math.floor(quarter / 4)),
    ];
    let calls = 0;
    let failing = false;
    await page.route(API.electricity, (route) => {
      calls++;
      if (failing) return route.fulfill({ status: 503, body: 'Service unavailable' });
      return route.fulfill({ json: responses[Math.min(calls, responses.length) - 1] });
    });
    await page.goto('/electricity');
    const status = page.getByTestId('data-updated');
    await expect(currentCard(page)).toContainText(/13\.00\s*c\/kWh/);
    await expect(status).toHaveText('Updated 13:05');

    // The next morning, the open tab has fetched that day's prices on its own.
    await page.clock.fastForward('12:00:00');
    await expect(currentCard(page)).toContainText(/31\.00\s*c\/kWh/);
    await expect(currentCard(page)).toContainText('Valid 01:00 – 01:15');
    await expect(status).toHaveText('Updated 01:05');
    expect(calls).toBe(2);

    // A refresh that fails leaves those prices on screen, saying how old they are.
    failing = true;
    await page.clock.fastForward('01:00:00');
    await expect(status).toHaveText('Refresh failed. Showing data from 01:05.');
    await expect(currentCard(page)).toContainText('Valid 02:00 – 02:15');
    await expect(currentCard(page)).toContainText(/32\.00\s*c\/kWh/);

    failing = false;
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(status).toHaveText('Updated 02:05');
  });

  test('draws negative prices below zero, as tall as they are', async ({ page }) => {
    await freezeClock(page);
    // -12, -1 and 0 c/kWh in the first three hours, positive after that.
    await respondWith(
      page,
      'electricity',
      dayOfPrices('2026-10-12', (quarter) => {
        const hour = Math.floor(quarter / 4);
        return [-12, -1, 0][hour] ?? hour;
      }),
    );
    await page.goto('/electricity');
    const bars = page.getByTestId('chart-bar');
    await expect(bars).toHaveCount(96);
    // Measure everything in one frame, even while the chart is sliding into view.
    const { baseline, samples } = await page.getByTestId('chart-zero-line').evaluate((line) => {
      const bars = document.querySelectorAll('[data-testid="chart-bar"]');
      return {
        baseline: line.getBoundingClientRect().bottom,
        samples: [0, 4, 8, 40].map((i) => {
          const { top, bottom, height } = bars[i].getBoundingClientRect();
          return { top, bottom, height };
        }),
      };
    });
    const [minus12, minus1, nothing, plus10] = samples;

    // Both signs meet the same baseline, allowing for subpixel rounding.
    for (const edge of [minus12.top, minus1.top, plus10.bottom]) {
      expect(Math.abs(edge - baseline)).toBeLessThan(0.5);
    }
    expect(minus12.height / minus1.height).toBeGreaterThan(8);
    expect(nothing.height).toBeLessThan(minus1.height);
    await expect(page.getByTestId('chart-y-axis')).toContainText('0');
    // The numbers stay available.
    await expect(page.getByRole('button', { name: /00:00: -12\.00 c\/kWh/ })).toHaveCount(1);
  });
});
