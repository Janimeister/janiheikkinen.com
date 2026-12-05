import type { Locator, Page } from '@playwright/test';
import { expect, test } from './api-mocks';
import AxeBuilder from '@axe-core/playwright';
import { expectAttribution, expectBackLink } from './helpers';
import {
  HFP_SAMPLE,
  HFP_SAMPLE_TRAMS,
  laterFix,
  mockHfpBroker,
  movedFix,
  sampleFix,
} from './hfp-broker';

async function setUp(page: Page) {
  // The staggered entrance animations move cards after they've been still for their delay, so a
  // click can land where a button was. Reduced motion turns them off.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    localStorage.setItem('cookie-consent', 'accepted');
    localStorage.setItem('app-language', 'en');
  });
}

/**
 * Removes the Fullscreen API, as on iPhone Safari, so the map opens as an overlay only. Where the
 * API works (headless Firefox), the browser's full screen takes the whole virtual screen instead of
 * the emulated viewport and swallows Esc while it switches.
 */
async function withoutFullscreenApi(page: Page) {
  await page.addInitScript(() => {
    for (const name of ['requestFullscreen', 'webkitRequestFullscreen']) {
      Object.defineProperty(Element.prototype, name, { value: undefined, configurable: true });
    }
  });
}

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(results.violations).toEqual([]);
}

test.describe('Tram map', () => {
  test.beforeEach(async ({ page }) => {
    await setUp(page);
    // Never reach the real broker from tests.
    await mockHfpBroker(page);
  });

  test('renders the static ASCII map with sea, tracks, stops and a legend', async ({ page }) => {
    await page.goto('/trams');
    await expect(page.locator('h1')).toHaveText('Tram Map');
    await expectBackLink(page);

    const map = page.getByTestId('tram-map');
    await expect(map).toBeVisible();
    await expect(map).toHaveAttribute('role', 'img');
    await expect(map).toHaveAttribute(
      'aria-label',
      /ASCII map of Helsinki with 13 tram lines and \d+ stops/,
    );
    await expect(map.locator('.map-row')).toHaveCount(67);
    await expect(map.locator('.sea').first()).toBeVisible();
    await expect(map.locator('.stop').first()).toBeVisible();
    await expect(map.locator('.line-shared').first()).toBeVisible();
    await expect(map.locator('.label', { hasText: 'KALLIO' })).toBeVisible();
    expect(await map.locator('.map-row').first().textContent()).toHaveLength(140);

    const legend = page.locator('app-glow-card', {
      has: page.getByRole('heading', { name: 'Legend' }),
    });
    await expect(legend.getByRole('listitem', { name: /^Line / })).toHaveCount(13);
    await expect(legend.getByRole('listitem', { name: 'Line 4' })).toHaveText('4');

    await expectAttribution(page, 'https://www.openstreetmap.org/copyright');
    await expectAttribution(page, 'https://www.hsl.fi/en/hsl/open-data');
  });

  test('switches views and character sets', async ({ page }) => {
    await page.goto('/trams');
    const map = page.getByTestId('tram-map');
    await expect(page.getByRole('button', { name: 'City centre' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await page.getByRole('button', { name: 'Whole network' }).click();
    await expect(page.getByRole('button', { name: 'Whole network' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(map.locator('.map-row')).toHaveCount(48);

    await page.getByRole('button', { name: 'Compact' }).click();
    await expect(map.locator('.map-row')).toHaveCount(40);

    await expect(map).not.toContainText('─');
    await page.getByRole('button', { name: 'Unicode' }).click();
    await expect(map).toContainText('─');
  });

  test('starts narrow screens on the compact view, which scrolls instead of shrinking', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/trams');
    await expect(page.getByRole('button', { name: 'Compact' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.getByTestId('tram-map').locator('.map-row')).toHaveCount(40);
    const region = page.getByTestId('tram-map-region');
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    expect(await region.evaluate((el) => el.scrollWidth >= el.clientWidth)).toBe(true);
  });

  test('shows an error when the map data cannot be loaded', async ({ page }) => {
    await page.route('**/data/helsinki-trams.json', (route) => route.fulfill({ status: 500 }));
    await page.goto('/trams');
    await expect(page.locator('p.text-red-400', { hasText: 'Could not load' })).toBeVisible();
  });

  test('is translated into Finnish', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('app-language', 'fi'));
    await page.goto('/trams');
    await expect(page.locator('h1')).toHaveText('Ratikkakartta');
    await expect(page.getByTestId('tram-map')).toHaveAttribute(
      'aria-label',
      /ASCII-kartta Helsingistä/,
    );
  });
});

test.describe('Live trams', () => {
  test.beforeEach(async ({ page }) => setUp(page));

  test('draws trams from the recorded HFP feed, once each despite the 4× copies', async ({
    page,
  }) => {
    const broker = await mockHfpBroker(page, { replay: HFP_SAMPLE });
    await page.goto('/trams');
    await broker.subscribed();

    await expect(page.getByTestId('tram-status')).toHaveText('Live');
    await expect(page.getByTestId('tram-count')).toHaveText(`Trams: ${HFP_SAMPLE_TRAMS}`);
    await expect(page.getByTestId('tram-map')).toHaveAttribute(
      'aria-label',
      new RegExp(`${HFP_SAMPLE_TRAMS} trams on the map\\.$`),
    );
    const overlay = page.getByTestId('tram-overlay');
    await expect(overlay).toHaveAttribute('aria-hidden', 'true');
    await expect(overlay.locator('.tram.line-13').first()).toBeVisible();
    // Trams sharing a spot, as at the Ruskeasuo depot, merge into one marker.
    await expect(overlay.locator('.tram-cluster').first()).toHaveText('*');
    // Raide-Jokeri is in the feed but not on the map.
    await expect(overlay).not.toContainText('15');
  });

  test('dims depot runs', async ({ page }) => {
    // The sample's one depot run, an H line tram heading for Kuusitie.
    const depotRun = HFP_SAMPLE.filter((m) => m.topic.includes('/100HC3/'));
    const broker = await mockHfpBroker(page, { replay: depotRun });
    await page.goto('/trams');
    await broker.subscribed();
    await expect(page.getByTestId('tram-count')).toHaveText('Trams: 1');
    await expect(page.getByTestId('tram-overlay').locator('.tram')).toHaveText('H');
    await expect(page.getByTestId('tram-overlay').locator('.tram')).toHaveClass('tram tram-dim');
  });

  test('connects with the level 0–3 subscription', async ({ page }) => {
    const broker = await mockHfpBroker(page);
    await page.goto('/trams');
    await broker.subscribed();
    expect(broker.subscriptions).toEqual([
      [
        '/hfp/v2/journey/ongoing/vp/tram/+/+/+/+/+/+/+/0/#',
        '/hfp/v2/journey/ongoing/vp/tram/+/+/+/+/+/+/+/1/#',
        '/hfp/v2/journey/ongoing/vp/tram/+/+/+/+/+/+/+/2/#',
        '/hfp/v2/journey/ongoing/vp/tram/+/+/+/+/+/+/+/3/#',
        '/hfp/v2/journey/ongoing/vjout/tram/#',
      ],
    ]);
  });

  test('reconnects when the connection drops', async ({ page }) => {
    const broker = await mockHfpBroker(page, { replay: HFP_SAMPLE });
    await page.goto('/trams');
    await broker.subscribed();
    await expect(page.getByTestId('tram-status')).toHaveText('Live');

    await broker.closeAll();
    await expect(page.getByTestId('tram-status')).toHaveText('Reconnecting…');
    // Trams stay on the map while reconnecting.
    await expect(page.getByTestId('tram-count')).toHaveText(`Trams: ${HFP_SAMPLE_TRAMS}`);
    await broker.subscribed(2);
    await expect(page.getByTestId('tram-status')).toHaveText('Live');
  });

  test('goes offline with the network', async ({ page, context }) => {
    const broker = await mockHfpBroker(page);
    await page.goto('/trams');
    await broker.subscribed();
    await expect(page.getByTestId('tram-status')).toHaveText('Live');

    await context.setOffline(true);
    await expect(page.getByTestId('tram-status')).toHaveText('Offline');
    await context.setOffline(false);
    await expect(page.getByTestId('tram-status')).toHaveText('Live');
  });

  test('has no axe violations with trams on the map', async ({ page }) => {
    const broker = await mockHfpBroker(page, { replay: HFP_SAMPLE });
    await page.goto('/trams');
    await broker.subscribed();
    await expect(page.getByTestId('tram-count')).toHaveText(`Trams: ${HFP_SAMPLE_TRAMS}`);
    await expectNoAxeViolations(page);
  });
});

test.describe('Choosing lines and trams', () => {
  test.beforeEach(async ({ page }) => setUp(page));

  /** Line 13 trams in the sample, and those of them inside the default city centre view. */
  const LINE_13_TRAMS = 6;
  const LINE_13_TRAMS_IN_VIEW = 5;
  const tram = (page: Page, key: string) => page.locator(`[data-tram-key="${key}"]`);

  test('follows only the chosen lines, each with its own subscription', async ({ page }) => {
    const broker = await mockHfpBroker(page, { replay: HFP_SAMPLE });
    await page.goto('/trams');
    await broker.subscribed();
    const count = page.getByTestId('tram-count');
    const overlay = page.getByTestId('tram-overlay');
    await expect(count).toHaveText(`Trams: ${HFP_SAMPLE_TRAMS}`);
    await expect(page.getByRole('button', { name: 'All', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await page.getByRole('button', { name: 'None', exact: true }).click();
    await expect(count).toHaveText('Trams: 0');
    await expect(overlay.locator('.tram')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Line 4', exact: true })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await expect
      .poll(() => broker.unsubscriptions)
      .toEqual([
        [
          '/hfp/v2/journey/ongoing/vp/tram/+/+/+/+/+/+/+/0/#',
          '/hfp/v2/journey/ongoing/vp/tram/+/+/+/+/+/+/+/1/#',
          '/hfp/v2/journey/ongoing/vp/tram/+/+/+/+/+/+/+/2/#',
          '/hfp/v2/journey/ongoing/vp/tram/+/+/+/+/+/+/+/3/#',
        ],
      ]);

    // Line 4 has its own route id, plus the variant `1004 4` seen in the feed.
    await page.getByRole('button', { name: 'Line 4', exact: true }).click();
    await broker.subscribed(2);
    expect(broker.subscriptions[1]).toEqual(
      ['1004', '1004 4'].flatMap((route) =>
        [0, 1, 2, 3].map(
          (level) => `/hfp/v2/journey/ongoing/vp/tram/+/+/${route}/+/+/+/+/${level}/#`,
        ),
      ),
    );
    await expect(page.getByText('Trams of a line you add appear as they next move.')).toBeVisible();
    // A line's trams come back as they report again; other lines stay away.
    broker.publish([laterFix(sampleFix(648), 5), laterFix(sampleFix(650), 5)]);
    await expect(count).toHaveText('Trams: 1');
    await expect(overlay.locator('.tram')).toHaveText('4');

    await page.getByRole('button', { name: 'All', exact: true }).click();
    await broker.subscribed(3);
    expect(broker.subscriptions[2]).toEqual(broker.subscriptions[0].slice(0, 4));
  });

  for (const [line, route] of [
    ['1', '1001T'],
    ['5', '1005T'],
  ]) {
    test(`shows harbour tram ${line}T when only line ${line} is selected`, async ({ page }) => {
      const broker = await mockHfpBroker(page);
      await page.goto('/trams');
      await broker.subscribed();

      await page.getByRole('button', { name: 'None', exact: true }).click();
      await page.getByRole('button', { name: `Line ${line}`, exact: true }).click();
      await broker.subscribed(2);
      expect(broker.subscriptions[1].some((filter) => filter.split('/')[9] === route)).toBe(true);

      const sample = sampleFix(648);
      const topic = sample.topic.split('/');
      topic[9] = route;
      const { VP } = JSON.parse(sample.payload);
      broker.publish([
        {
          topic: topic.join('/'),
          payload: JSON.stringify({ VP: { ...VP, desi: `${line}T`, route } }),
        },
      ]);

      await expect(page.getByTestId('tram-count')).toHaveText('Trams: 1');
      await expect(page.getByTestId('tram-overlay').locator('.tram')).toHaveText(`${line}T`);
      await page.getByLabel('Show depot runs').uncheck();
      await expect(page.getByTestId('tram-count')).toHaveText('Trams: 1');
    });
  }

  test('hides one line, and depot runs', async ({ page }) => {
    const broker = await mockHfpBroker(page, { replay: HFP_SAMPLE });
    await page.goto('/trams');
    await broker.subscribed();
    const count = page.getByTestId('tram-count');
    const overlay = page.getByTestId('tram-overlay');
    await expect(count).toHaveText(`Trams: ${HFP_SAMPLE_TRAMS}`);

    // The sample's one depot run is an H line tram.
    await expect(tram(page, '40/443')).toHaveAttribute('aria-label', 'Line H to Kuusitie');
    await page.getByLabel('Show depot runs').uncheck();
    await expect(count).toHaveText(`Trams: ${HFP_SAMPLE_TRAMS - 1}`);
    await expect(tram(page, '40/443')).toHaveCount(0);
    await page.getByLabel('Show depot runs').check();
    await expect(tram(page, '40/443')).toHaveCount(1);

    await expect(overlay.locator('.tram.line-13').first()).toBeVisible();
    await page.getByRole('button', { name: 'Line 13', exact: true }).click();
    await expect(count).toHaveText(`Trams: ${HFP_SAMPLE_TRAMS - LINE_13_TRAMS}`);
    await expect(overlay.locator('.tram.line-13')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'All', exact: true })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    // The H line has no button of its own: only "all lines" follows it.
    await expect(tram(page, '40/443')).toHaveCount(0);
  });

  test('draws trails behind moving trams when turned on', async ({ page }) => {
    const broker = await mockHfpBroker(page, { replay: HFP_SAMPLE });
    await page.goto('/trams');
    await broker.subscribed();
    // A line 4 tram moves three cells east, one report per cell.
    const start = sampleFix(648);
    broker.publish([1, 2, 3].map((k) => movedFix(start, k, { lon: 0.001 * k })));

    const overlay = page.getByTestId('tram-overlay');
    const trails = page.getByTestId('tram-trails');
    // Off with reduced motion, which these tests ask for.
    await expect(trails).not.toBeChecked();
    await expect(overlay.locator('.trail')).toHaveCount(0);

    await trails.check();
    await expect(overlay.locator('.trail.line-4').first()).toBeVisible();
    await expect(page.locator('li', { hasText: 'Trail: where a tram was last' })).toBeVisible();
    await expectNoAxeViolations(page);
    await trails.uncheck();
    await expect(overlay.locator('.trail')).toHaveCount(0);
  });

  test('subscribes to every position in smooth mode', async ({ page }) => {
    const broker = await mockHfpBroker(page, { replay: HFP_SAMPLE });
    await page.goto('/trams');
    await broker.subscribed();
    const smooth = page.getByTestId('tram-smooth');
    await expect(smooth).not.toBeChecked();
    await expect(page.getByTestId('tram-smooth-note')).toHaveCount(0);

    await smooth.check();
    await broker.subscribed(2);
    expect(broker.subscriptions[1]).toEqual(['/hfp/v2/journey/ongoing/vp/tram/+/+/+/+/+/+/+/+/#']);
    await expect.poll(() => broker.unsubscriptions).toEqual([broker.subscriptions[0].slice(0, 4)]);
    await expect(page.getByTestId('tram-smooth-note')).toContainText('15 times the data');
    await expect(page.getByTestId('tram-count')).toHaveText(`Trams: ${HFP_SAMPLE_TRAMS}`);

    await smooth.uncheck();
    await broker.subscribed(3);
    expect(broker.subscriptions[2]).toEqual(broker.subscriptions[0].slice(0, 4));
  });

  test('remembers the chosen view in this browser', async ({ page }) => {
    const broker = await mockHfpBroker(page);
    await page.goto('/trams');
    await broker.subscribed();
    await page.getByRole('button', { name: 'Whole network' }).click();
    await page.getByRole('button', { name: 'Unicode' }).click();
    await page.getByTestId('tram-smooth').check();

    await page.reload();
    await expect(page.getByRole('button', { name: 'Whole network' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.getByRole('button', { name: 'Unicode' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.getByTestId('tram-smooth')).toBeChecked();
    await expect(page.getByTestId('tram-map').locator('.map-row')).toHaveCount(48);
  });

  test('shows the details of a selected tram', async ({ page }) => {
    const broker = await mockHfpBroker(page, { replay: HFP_SAMPLE });
    await page.goto('/trams');
    await broker.subscribed();
    await expect(page.getByText('Select a tram on the map for its details.')).toBeVisible();

    const target = tram(page, '40/650');
    await expect(target).toHaveAttribute('aria-label', 'Line 13 to Ilmala');
    await target.click();
    await expect(target).toHaveAttribute('aria-pressed', 'true');
    const details = page.getByTestId('tram-details');
    await expect(details.getByRole('heading', { name: 'Line 13 to Ilmala' })).toHaveText('Ilmala');
    await expect(details.getByTestId('tram-speed')).toHaveText('13 km/h');
    await expect(details.getByTestId('tram-schedule')).toHaveText('On time');
    await expect(details.getByTestId('tram-next-stop')).toHaveText('Eevanmäki');
    await expect(details.getByTestId('tram-updated')).toHaveText(/^\d+ s ago$/);
    await expect(details).toContainText('Closed');
    await expect(page.getByTestId('tram-announcement')).toHaveText(
      'Line 13 to Ilmala. Schedule: On time. Next stop: Eevanmäki.',
    );

    // Selecting it again deselects it.
    await target.click();
    await expect(details).toBeHidden();
    await expect(target).toHaveAttribute('aria-pressed', 'false');

    await target.click();
    await details.getByRole('button', { name: 'Close tram details' }).click();
    await expect(details).toBeHidden();
    await expect(target).toBeFocused();
  });

  test('offers the other trams under a cluster', async ({ page }) => {
    const broker = await mockHfpBroker(page, { replay: HFP_SAMPLE });
    await page.goto('/trams');
    await broker.subscribed();
    // Two line 1 trams, to Käpylä and to Eira, meet at Viiskulma.
    await tram(page, '40/110').click();
    const details = page.getByTestId('tram-details');
    await expect(details.getByRole('heading')).toHaveText('Käpylä');
    await details.getByRole('button', { name: 'Line 1 to Eira' }).click();
    await expect(details.getByRole('heading')).toHaveText('Eira');
    await expect(details.getByTestId('tram-schedule')).toHaveText('1 min late');
    await expect(details.getByRole('button', { name: 'Line 1 to Käpylä' })).toBeVisible();
  });

  test('moves between trams with the keyboard', async ({ page }) => {
    const broker = await mockHfpBroker(page, { replay: HFP_SAMPLE });
    await page.goto('/trams');
    await broker.subscribed();
    const list = page.getByRole('navigation', { name: 'Trams on the map' });
    await expect(list.getByRole('list', { name: 'Line 13' }).getByRole('button')).toHaveCount(
      LINE_13_TRAMS_IN_VIEW,
    );

    await page.getByTestId('tram-map-region').focus();
    await page.keyboard.press('Tab');
    await expect(tram(page, '40/403')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(tram(page, '40/409')).toBeFocused();
    await page.keyboard.press('End');
    await expect(tram(page, '40/443')).toBeFocused();
    await page.keyboard.press('Enter');
    const details = page.getByTestId('tram-details');
    await expect(details.getByRole('heading')).toHaveText('Kuusitie');
    await expect(details).toContainText('Depot run');
    // Escape closes the details and returns to the tram.
    await page.keyboard.press('Escape');
    await expect(details).toBeHidden();
    await expect(tram(page, '40/443')).toBeFocused();
  });

  test('pauses and resumes the live feed', async ({ page }) => {
    const broker = await mockHfpBroker(page, { replay: HFP_SAMPLE });
    await page.goto('/trams');
    await broker.subscribed();
    const status = page.getByTestId('tram-status');
    await expect(status).toHaveText('Live');

    await page.getByRole('button', { name: 'Pause' }).click();
    await expect(status).toHaveText('Paused');
    // The trams stay where they were last seen.
    await expect(page.getByTestId('tram-count')).toHaveText(`Trams: ${HFP_SAMPLE_TRAMS}`);
    await page.getByRole('button', { name: 'Resume' }).click();
    await broker.subscribed(2);
    await expect(status).toHaveText('Live');
    expect(broker.connections).toHaveLength(2);
  });

  test('disconnects while the tab is hidden', async ({ page }) => {
    const broker = await mockHfpBroker(page);
    await page.goto('/trams');
    await broker.subscribed();
    const status = page.getByTestId('tram-status');
    await expect(status).toHaveText('Live');
    const setVisibility = (state: DocumentVisibilityState) =>
      page.evaluate((value) => {
        Object.defineProperty(document, 'visibilityState', { value, configurable: true });
        document.dispatchEvent(new Event('visibilitychange'));
      }, state);

    await setVisibility('hidden');
    await expect(status).toHaveText('Offline');
    await setVisibility('visible');
    await broker.subscribed(2);
    await expect(status).toHaveText('Live');
  });

  test('has no axe violations with a line filter and a tram selected', async ({ page }) => {
    const broker = await mockHfpBroker(page, { replay: HFP_SAMPLE });
    await page.goto('/trams');
    await broker.subscribed();
    await tram(page, '40/110').click();
    await expect(page.getByTestId('tram-details')).toBeVisible();
    await page.getByRole('button', { name: 'Line 13', exact: true }).click();
    await expectNoAxeViolations(page);
  });
});

test.describe('Full-screen map', () => {
  test.beforeEach(async ({ page }) => {
    await setUp(page);
    await withoutFullscreenApi(page);
    await mockHfpBroker(page, { replay: HFP_SAMPLE });
  });

  test('opens over the page and closes with its button', async ({ page }) => {
    await page.goto('/trams');
    await expect(page.getByTestId('tram-map')).toBeVisible();

    await page.getByRole('button', { name: 'Full screen' }).click();
    const dialog = page.getByRole('dialog', { name: 'Tram map in full screen' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByTestId('tram-map')).toBeVisible();
    await expect(dialog.getByTestId('tram-status')).toHaveText('Live');
    const exit = dialog.getByRole('button', { name: 'Exit full screen' });
    await expect(exit).toBeFocused();

    await exit.click();
    await expect(dialog).toBeHidden();
    await expect(page.getByTestId('tram-map')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Full screen' })).toBeFocused();
  });

  test('closes with Escape', async ({ page }) => {
    await page.goto('/trams');
    await page.getByRole('button', { name: 'Full screen' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
  });

  test('leaves the next page scrollable when navigating away while open', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/');
    await page.goto('/trams');
    await page.getByRole('button', { name: 'Full screen' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.goBack();
    await expect(page.locator('app-hero h1')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('');
    expect(errors).toEqual([]);
  });

  test('keeps keyboard focus inside', async ({ page }) => {
    await page.goto('/trams');
    await page.getByRole('button', { name: 'Full screen' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('button', { name: 'Exit full screen' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(dialog.getByTestId('tram-map-region')).toBeFocused();
    // The trams take a single Tab stop, the first one in the list.
    const firstTram = dialog.locator('[data-tram-key="40/403"]');
    await expect(firstTram).toHaveAttribute('tabindex', '0');
    await page.keyboard.press('Tab');
    await expect(firstTram).toBeFocused();
    // Past the last control back to the first one.
    await page.keyboard.press('Tab');
    await expect(dialog.getByRole('button', { name: 'Pause' })).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(firstTram).toBeFocused();
  });

  test('fills a phone screen, fits the compact map on it and zooms in', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/trams');
    const fontSize = (map: Locator) =>
      map.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    const cardFont = await fontSize(page.getByTestId('tram-map'));

    await page.getByRole('button', { name: 'Full screen' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    expect(await dialog.boundingBox()).toEqual({ x: 0, y: 0, width: 375, height: 812 });
    // The page behind doesn't scroll.
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe(
      'hidden',
    );

    const map = dialog.getByTestId('tram-map');
    await expect(map.locator('.map-row')).toHaveCount(40);
    const region = dialog.getByTestId('tram-map-region');
    await expect
      .poll(() =>
        region.evaluate(
          (el) => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight,
        ),
      )
      .toBe(true);
    const fittedFont = await fontSize(map);
    expect(fittedFont).toBeGreaterThan(cardFont);

    const zoomOut = dialog.getByRole('button', { name: 'Zoom out' });
    await expect(zoomOut).toBeDisabled();
    await dialog.getByRole('button', { name: 'Zoom in' }).click();
    await expect.poll(() => fontSize(map)).toBeCloseTo(fittedFont * 1.5, 1);
    // Zoomed in, the map pans by scrolling, centred on where it was.
    expect(
      await region.evaluate((el) => el.scrollWidth > el.clientWidth && el.scrollLeft > 0),
    ).toBe(true);
    await zoomOut.click();
    await expect.poll(() => fontSize(map)).toBeCloseTo(fittedFont, 1);

    await dialog.getByRole('button', { name: 'Exit full screen' }).click();
    await expect(dialog).toBeHidden();
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).not.toBe(
      'hidden',
    );
  });

  test('has no axe violations', async ({ page }) => {
    await page.goto('/trams');
    await page.getByRole('button', { name: 'Full screen' }).click();
    await expect(page.getByRole('dialog').getByTestId('tram-map')).toBeVisible();
    await expectNoAxeViolations(page);
  });
});

// The only test with the real Fullscreen API, where the browser grants it.
test.describe("Full-screen map with the browser's full screen", () => {
  test.beforeEach(async ({ page }) => {
    await setUp(page);
    await mockHfpBroker(page, { replay: HFP_SAMPLE });
  });

  test("uses the browser's own full screen where it can, and closes with it", async ({ page }) => {
    await page.goto('/trams');
    const nativeFullscreen = () => page.evaluate(() => !!document.fullscreenElement);
    await page.getByRole('button', { name: 'Full screen' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    // Not every browser grants it headless; the overlay is the full screen then.
    const granted = await expect
      .poll(nativeFullscreen, { timeout: 3_000 })
      .toBe(true)
      .then(() => true)
      .catch(() => false);
    test.skip(!granted, "This browser doesn't grant full screen here");

    await expect(dialog.getByRole('button', { name: 'Exit full screen' })).toBeFocused();
    // Leaving the browser's full screen, as Esc or Android's back gesture do, closes the map too.
    await page.evaluate(() => document.exitFullscreen());
    await expect(dialog).toBeHidden();

    // And closing the map leaves the browser's full screen.
    await page.getByRole('button', { name: 'Full screen' }).click();
    await expect.poll(nativeFullscreen, { timeout: 3_000 }).toBe(true);
    await dialog.getByRole('button', { name: 'Exit full screen' }).click();
    await expect.poll(nativeFullscreen).toBe(false);
  });
});
