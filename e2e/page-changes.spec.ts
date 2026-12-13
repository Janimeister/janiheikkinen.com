import type { Page } from '@playwright/test';
import { API, expect, test } from './api-mocks';
import { mockHfpBroker } from './hfp-broker';

const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

test.describe('Moving between pages', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('cookie-consent', 'accepted');
      localStorage.setItem('app-language', 'en');
    });
  });

  for (const viewport of [
    { width: 375, height: 667 },
    { width: 1280, height: 720 },
  ]) {
    test(`opens a page at its top with focus on its heading, and Back returns to the spot (${viewport.width}px)`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await page.goto('/');
      const link = page.locator('app-home a[href="/sorting"]');
      await link.scrollIntoViewIfNeeded();
      const before = await scrollY(page);
      expect(before).toBeGreaterThan(100);

      await link.focus();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(/\/sorting$/);
      const heading = page.locator('main h1');
      await expect(heading).toHaveText('Sorting Algorithms');
      await expect(heading).toBeFocused();
      await expect.poll(() => scrollY(page)).toBe(0);
      const box = (await heading.boundingBox())!;
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);

      await page.goBack();
      await expect(page).toHaveURL(/\/$/);
      await expect.poll(async () => Math.abs((await scrollY(page)) - before)).toBeLessThan(5);
      await expect(link).toBeFocused();
      await expect(link).toBeInViewport();

      await page.goForward();
      await expect(page).toHaveURL(/\/sorting$/);
      await expect.poll(() => scrollY(page)).toBe(0);
    });
  }

  for (const interrupted of [false, true]) {
    test(
      interrupted
        ? 'stops restoring when the visitor scrolls'
        : 'restores the footer after prices load',
      async ({ page }) => {
        await page.goto('/electricity');
        const bars = page.getByTestId('table-bar');
        await expect(bars).toHaveCount(96);
        const notices = page.locator('app-footer a');
        await notices.scrollIntoViewIfNeeded();
        await notices.focus();
        const before = await scrollY(page);
        await page.keyboard.press('Enter');
        await expect(page).toHaveURL(/\/third-party-notices$/);
        await expect(page.locator('main h1')).toBeFocused();

        // On Back the placeholder page is too short to reach the saved position.
        let release!: () => void;
        const held = new Promise<void>((resolve) => (release = resolve));
        await page.route(API.electricity, async (route) => {
          await held;
          await route.fallback();
        });
        try {
          await page.goBack();
          await expect(page.locator('app-electricity-page .animate-pulse').first()).toBeVisible();
          await expect.poll(() => scrollY(page)).toBeGreaterThan(0);
          expect(await scrollY(page)).toBeLessThan(before);
          if (interrupted) {
            await page.keyboard.press('Home');
            await expect.poll(() => scrollY(page)).toBe(0);
          }
        } finally {
          release();
        }

        await expect(bars).toHaveCount(96);
        await expect
          .poll(async () => Math.abs((await scrollY(page)) - (interrupted ? 0 : before)))
          .toBeLessThan(5);
        if (interrupted) {
          await expect(notices).not.toBeFocused();
        } else {
          await expect(notices).toBeFocused();
          await expect(notices).toBeInViewport();
        }
      },
    );
  }

  test('leaves the scroll position alone when only the address query changes', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.route('**/api/digitransit', async (route) => {
      const { query } = route.request().postDataJSON();
      const stop = {
        gtfsId: 'HSL:1130446',
        name: 'Kauppatori',
        code: 'H0405',
        platformCode: null,
        desc: 'Pohjoisesplanadi',
        vehicleMode: 'TRAM',
        routes: [{ shortName: '2' }],
      };
      const json = query.includes('query Search')
        ? { data: { stations: [], stops: [stop] } }
        : { data: { place: { ...stop, stoptimesWithoutPatterns: [] } } };
      await route.fulfill({ json });
    });
    await page.goto('/departures');
    await page.getByTestId('departures-search').fill('Kauppatori');
    const result = page.getByTestId('departures-results').getByRole('button').first();
    await expect(result).toBeVisible();
    await page.evaluate(() => window.scrollTo({ top: 120, behavior: 'instant' }));
    const before = await scrollY(page);
    expect(before).toBeGreaterThan(0);

    await result.click();
    await expect(page).toHaveURL(/stop=HSL(:|%3A)1130446/);
    await expect(page.getByTestId('departure-board')).toBeVisible();
    expect(await scrollY(page)).toBe(before);
  });
});

test.describe('Without browser storage', () => {
  test.beforeEach(async ({ page }) => {
    // As in a browser that blocks site data: merely reading `localStorage` throws.
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        get() {
          throw new DOMException('The operation is insecure.', 'SecurityError');
        },
      });
    });
    await mockHfpBroker(page);
  });

  test('the app still starts: the privacy note dismisses and Explore opens', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/');

    const note = page.getByRole('complementary', { name: 'Privacy note' });
    await expect(note).toBeVisible();
    await note.getByRole('button', { name: 'Got it' }).click();
    await expect(note).toHaveCount(0);

    await page.keyboard.press('Control+k');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    expect(errors).toEqual([]);
  });

  test('every page that remembers settings still works', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const pages = [
      ['/departures', 'Departures'],
      ['/trams', 'Tram Map'],
      ['/pet', 'Virtual Pet'],
      ['/electricity', 'Electricity Prices'],
      ['/snake', 'Snake Game'],
      ['/spora', 'SPORA'],
      ['/evolution', 'Evolution.exe'],
      ['/orbital', 'Orbital'],
      ['/packet-panic', 'Packet Panic'],
      ['/ascii-abyss', 'ASCII Abyss'],
    ] as const;
    for (const [path, heading] of pages) {
      await page.goto(path);
      await expect(page.locator('h1')).toHaveText(heading);
      await expect(page.locator('[ngh]')).toHaveCount(0);
    }
    // Interactions that store something must not throw either.
    await page.goto('/pet');
    await page.getByRole('textbox').fill('Testy');
    await page.getByRole('textbox').press('Enter');
    await page.goto('/electricity');
    await page.getByRole('button', { name: /Sauna/ }).click();
    await expect(page.getByRole('button', { name: /Sauna/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await page.getByRole('link', { name: 'FI Suomi', exact: true }).click();
    await expect(page).toHaveURL(/\/fi\/electricity$/);
    expect(errors).toEqual([]);
  });
});
