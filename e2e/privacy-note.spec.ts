import type { Page } from '@playwright/test';
import { expect, test } from './api-mocks';

/** Whether the focused element is on screen and not covered by anything, the fixed header included. */
function focusIsVisible(page: Page) {
  return page.evaluate(() => {
    const element = document.activeElement as HTMLElement | null;
    if (!element || element === document.body) return { ok: false, label: 'body' };
    const box = element.getBoundingClientRect();
    const x = Math.min(Math.max(box.left + box.width / 2, 0), window.innerWidth - 1);
    const y = Math.min(Math.max(box.top + Math.min(box.height / 2, 10), 0), window.innerHeight - 1);
    const onTop = document.elementFromPoint(x, y);
    const inView = box.bottom > 0 && box.top < window.innerHeight;
    return {
      ok: inView && !!onTop && (element === onTop || element.contains(onTop)),
      label: element.textContent?.trim().slice(0, 40) || element.tagName,
    };
  });
}

const VARIANTS = [
  { path: '/', name: 'Privacy note', dismiss: 'Got it', details: 'Details' },
  { path: '/fi', name: 'Tietosuoja', dismiss: 'Selvä', details: 'Lisätietoja' },
] as const;

test.describe('Privacy note on a first visit', () => {
  for (const { path, name, dismiss, details } of VARIANTS) {
    test(`never hides keyboard focus and fits the screen (${path})`, async ({ page }) => {
      for (const viewport of [
        { width: 375, height: 667 },
        { width: 320, height: 568 },
      ]) {
        await page.setViewportSize(viewport);
        await page.goto(path);
        const note = page.getByRole('complementary', { name });
        await expect(note).toBeVisible();
        await expect(page.locator('[ngh]')).toHaveCount(0);

        // Clear of the fixed header, short enough to read whole, and dismissable on the first screen.
        const header = (await page.locator('app-navbar nav').boundingBox())!;
        const card = (await note.locator('div').first().boundingBox())!;
        expect(card.y).toBeGreaterThanOrEqual(header.y + header.height);
        expect(card.height).toBeLessThan(viewport.height / 2);
        const button = note.getByRole('button', { name: dismiss });
        const buttonBox = (await button.boundingBox())!;
        expect(buttonBox.y + buttonBox.height).toBeLessThanOrEqual(viewport.height);

        // The full text is behind "Details", and reachable.
        await note.getByText(details).click();
        await expect(note.getByText(/localStorage/)).toBeVisible();
        await note.getByText(details).click();

        await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
        for (let i = 0; i < 14; i++) {
          await page.keyboard.press('Tab');
          // Allow the browser to paint the newly focused control before hit-testing.
          await expect
            .poll(async () => {
              const focus = await focusIsVisible(page);
              return focus.ok || `focus on "${focus.label}" is covered or off screen`;
            })
            .toBe(true);
        }
      }
    });
  }

  test('is in place from the first paint, and gone once dismissed', async ({ page }) => {
    await page.goto('/');
    // The head script shows it before the app starts, so nothing below it jumps later.
    expect(
      await page.evaluate(() => document.documentElement.classList.contains('privacy-note-unread')),
    ).toBe(true);
    const note = page.getByRole('complementary', { name: 'Privacy note' });
    await note.getByRole('button', { name: 'Got it' }).click();
    await expect(note).toHaveCount(0);
    await page.reload();
    await expect(page.locator('[ngh]')).toHaveCount(0);
    await expect(note).toHaveCount(0);
    expect(
      await page.evaluate(() => document.documentElement.classList.contains('privacy-note-unread')),
    ).toBe(false);
  });
});
