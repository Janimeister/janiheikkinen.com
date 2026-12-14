import type { Locator } from '@playwright/test';
import { expect, respondWith, test } from './api-mocks';
import { WEATHER } from './fixtures/api-data';
import { mockHfpBroker } from './hfp-broker';

/** Every page with the shared page heading, by path. */
const PAGES = [
  'weather',
  'electricity',
  'trams',
  'departures',
  'github',
  'ascii',
  'chat',
  'snake',
  'spora',
  'evolution',
  'orbital',
  'packet-panic',
  'ascii-abyss',
  'pet',
  'sorting',
  'searching',
  'pathfinding',
  'third-party-notices',
];

/**
 * How far the element's rendered text reaches past the right edge of the viewport or of the
 * card it sits in, in px. The page itself hides horizontal overflow, so checking the document's
 * width would miss text cut off at the edge.
 */
function textOverflow(element: Locator) {
  return element.evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const card = el.closest('app-glow-card') ?? document.body;
    const limit = Math.min(window.innerWidth, card.getBoundingClientRect().right);
    const right = Math.max(...[...range.getClientRects()].map((rect) => rect.right));
    return Math.max(0, Math.round(right - limit));
  });
}

test.describe('Small screens', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('cookie-consent', 'accepted'));
    await mockHfpBroker(page);
  });

  for (const width of [320, 375]) {
    for (const prefix of ['', '/fi']) {
      test(`page headings fit at ${width}px (${prefix || '/'})`, async ({ page }) => {
        await page.setViewportSize({ width, height: 700 });
        for (const path of PAGES) {
          await page.goto(`${prefix}/${path}`);
          const heading = page.locator('main h1');
          await expect(heading).toBeVisible();
          expect(await textOverflow(heading), `${prefix}/${path}`).toBe(0);
        }
      });

      test(`the weather reading fits at ${width}px, even at -12.5 °C (${prefix || '/'})`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 700 });
        for (const temperature of [15.8, -12.5]) {
          await respondWith(page, 'weather', {
            ...WEATHER,
            current: { ...WEATHER.current, temperature_2m: temperature },
          });
          await page.goto(`${prefix}/weather`);
          const reading = page.getByTestId('weather-reading');
          await expect(reading).toContainText(`${temperature}°C`);
          expect(await textOverflow(reading), `${temperature}°C`).toBe(0);
        }
      });
    }
  }
});
