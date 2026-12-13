import { test, expect } from './api-mocks';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('cookie-consent', 'accepted'));
});

test('reroute all bursts, advance, and restore the best score', async ({ page }) => {
  await page.goto('/packet-panic');
  for (const row of ['ABC', 'CAB', 'ACB', 'BBA', 'BAC', 'CBA', 'CAB', 'CAB']) {
    for (const [i, r] of [...row].entries()) {
      await page.getByRole('button', { name: `Source ${i + 1} to router ${r}` }).click();
    }
    await page.getByRole('button', { name: 'Send burst' }).click();
  }
  await expect(page.getByText('Network stable!')).toBeVisible();
  await expect(page.getByTestId('delivered')).toHaveText('66 / 66');
  await page.getByRole('button', { name: 'Next stage' }).click();
  await expect(page.getByTestId('delivered')).toHaveText('0 / 80');
  await page.reload();
  await expect(page.getByText('Best 518')).toBeVisible();
});

test('auto-send pauses for Explore, then finishes and retries', async ({ page }) => {
  await page.clock.install();
  await page.goto('/packet-panic');
  await page.getByRole('button', { name: /Auto-send/ }).click();
  await page.clock.runFor(4100);
  await expect(page.getByTestId('delivered')).toHaveText('9 / 66');
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  await page.keyboard.press('Escape');
  await page.clock.runFor(5000);
  await expect(page.getByTestId('delivered')).toHaveText('9 / 66');
  await page.getByRole('button', { name: /Auto-send/ }).click();
  await page.clock.runFor(29000);
  await expect(page.getByText('Too many lost packets')).toBeVisible();
  await page.getByRole('button', { name: 'Retry stage' }).click();
  await expect(page.getByTestId('delivered')).toHaveText('0 / 66');
});

test.describe('Finnish touch routing', () => {
  test.use({ viewport: { width: 320, height: 740 }, hasTouch: true });
  test('touch changes the selected line and exposes a backlog', async ({ page }) => {
    await page.goto('/fi/packet-panic');
    const wire = page.getByRole('button', { name: 'Lähde 2 reitittimeen A' });
    await wire.tap();
    await expect(wire).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'Lähetä erä' }).tap();
    await expect(page.getByTestId('delivered')).toHaveText('6 / 66');
    await expect(page.locator('tbody tr').first().locator('td').nth(1)).toHaveText('3');
  });
});
