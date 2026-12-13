import { test, expect } from './api-mocks';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('cookie-consent', 'accepted'));
});

test('selects an inherited trait, pauses for Explore and spends only three berries', async ({
  page,
}) => {
  await page.goto('/evolution');
  const fin = page.getByRole('button', { name: /Fin ·/i });
  await fin.click();
  const sight = page.getByRole('button', { name: /Sight/ });
  await expect(sight).toContainText('4.0/6');
  await sight.click();
  await expect(sight).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Run generation' }).click();
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible();
  await page.getByRole('img', { name: /Meadow with/ }).click();
  await expect(page.getByRole('heading', { name: /Extra berries/ })).toContainText('2 left');
  await fin.click();
  await fin.click();
  await expect(fin).toBeDisabled();
  await page.getByRole('button', { name: 'Simulate to end' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Generation complete' })).toBeVisible();
  await page.getByRole('button', { name: 'Next generation' }).click();
  await expect(page.getByTestId('evo-generation')).toHaveText('2 / 8');
  await expect(sight).toHaveAttribute('aria-pressed', 'true');
  // A mutation can nudge the new family average either side of five.
  await expect(sight).toContainText(/(?:4\.[1-9]|5\.\d|6\.0)\/6/);
  await page.getByRole('button', { name: 'Run generation' }).click();
  await expect(page.getByRole('heading', { name: /Extra berries/ })).toContainText('3 left');
});

test('the clock respects pause, resume and fast playback', async ({ page }) => {
  await page.clock.install();
  await page.goto('/evolution');
  await page.getByRole('button', { name: 'Run generation' }).click();
  await page.clock.fastForward(3100);
  await page.getByRole('button', { name: 'Pause' }).click();
  const left = await page.getByTestId('evo-time').textContent();
  await page.clock.fastForward(15000);
  await expect(page.getByTestId('evo-time')).toHaveText(left!);
  await page.getByRole('button', { name: 'Pace 1×' }).click();
  await page.getByRole('button', { name: 'Resume' }).click();
  await page.clock.fastForward(4000);
  await expect(page.getByRole('heading', { name: 'Generation complete' })).toBeVisible();
});

test('plays through winter, retries the same meadow and can start a different world', async ({
  page,
}) => {
  await page.goto('/evolution');
  const meadow = page.getByRole('img', { name: /Meadow with/ });
  await expect(page.locator('app-evolution-page')).toContainText('World #42');
  await expect
    .poll(() =>
      meadow.evaluate(
        (el) => (el as HTMLCanvasElement).getContext('2d')!.getImageData(1, 1, 1, 1).data[3],
      ),
    )
    .toBe(255);
  const initial = await meadow.evaluate((el) => (el as HTMLCanvasElement).toDataURL());
  for (let i = 1; i <= 8; i++) {
    await expect(page.getByTestId('evo-generation')).toHaveText(i + ' / 8');
    await page.getByRole('button', { name: 'Run generation' }).click();
    await page.getByRole('button', { name: 'Simulate to end' }).click();
    if (i < 8) await page.getByRole('button', { name: 'Next generation' }).click();
  }
  await expect(page.getByRole('heading', { name: /Colony thriving|Winter took/ })).toBeVisible();
  await page.getByRole('button', { name: 'Retry this world' }).click();
  await expect(page.getByTestId('evo-generation')).toHaveText('1 / 8');
  expect((await meadow.evaluate((el) => (el as HTMLCanvasElement).toDataURL())) === initial).toBe(
    true,
  );
  await page.getByRole('button', { name: 'New world' }).click();
  await expect(page.locator('app-evolution-page')).not.toContainText(/World #42\b/);
});

test.describe('mobile', () => {
  test.use({ viewport: { width: 320, height: 700 }, hasTouch: true });
  test('uses the Finnish touch controls without overflow', async ({ page }) => {
    await page.goto('/fi/evolution');
    await page.getByRole('button', { name: /Bud ·/i }).tap();
    await page.getByRole('button', { name: /Nopeus/ }).tap();
    await page.getByRole('button', { name: 'Aloita sukupolvi' }).tap();
    await page.getByRole('button', { name: 'Tauko', exact: true }).tap();
    await page.getByRole('img', { name: /Niityllä/ }).tap();
    await expect(page.getByRole('heading', { name: /Lisämarjoja/ })).toContainText('2');
    await page.getByRole('button', { name: 'Simuloi loppuun' }).tap();
    await expect(page.getByRole('heading', { name: 'Sukupolvi päättyi' })).toBeVisible();
    expect(
      await page
        .locator('app-evolution-page section')
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBe(true);
  });
});
