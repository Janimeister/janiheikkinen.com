import { test, expect } from './api-mocks';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('cookie-consent', 'accepted'));
});

test('queues turns, pauses for Explore, records a loop and rewinds after reload', async ({
  page,
}) => {
  await page.goto('/spora');
  await page.getByRole('button', { name: 'Pasila', exact: true }).click();
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('button', { name: /Clear turn/ })).toContainText('Töölö');
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible();
  await page.keyboard.press('p');
  await page.getByRole('button', { name: 'Skip to end' }).click();
  await expect(page.getByTestId('spora-score')).not.toHaveText(/^0 /);
  await page.getByRole('button', { name: 'Start next loop' }).click();
  await expect(page.getByRole('heading', { name: 'Pasila' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Pasila' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Asema.*Wait/ })).toBeVisible();
  await page.getByRole('button', { name: '1', exact: true }).click();
  await page.getByRole('button', { name: 'Rewind' }).click();
  await expect(page.getByRole('heading', { name: 'Asema' })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('spora-daily'))).toBeNull();
});

test('shared replays reproduce the score without writing to the viewer’s save', async ({
  page,
}) => {
  await page.goto('/spora');
  await page.getByRole('button', { name: /↑ Pasila/ }).click();
  await page.getByRole('button', { name: 'Skip to end' }).click();
  const score = await page.getByTestId('spora-score').textContent();
  await page.getByRole('button', { name: 'Copy score & replay' }).click();
  const url = (await page.getByRole('textbox').inputValue()).split('\n')[1];
  await page.evaluate(() => localStorage.removeItem('spora-daily'));
  await page.goto('/');
  await page.goto(url);
  await page.getByRole('button', { name: 'Watch replay' }).click();
  await page.getByRole('button', { name: 'Skip to end' }).click();
  await expect(page.getByTestId('spora-score')).toHaveText(score!);
  expect(await page.evaluate(() => localStorage.getItem('spora-daily'))).toBeNull();
  await page.getByRole('link', { name: 'Play today’s challenge' }).click();
  await expect(page.getByRole('heading', { name: 'Asema' })).toBeVisible();
});

test('runs a full minute and supports pausing without losing time', async ({ page }) => {
  await page.clock.install();
  await page.goto('/spora');
  await page.getByRole('button', { name: 'Kamppi', exact: true }).click();
  await page.clock.fastForward(5000);
  await expect(page.getByTestId('spora-score')).not.toHaveText(/^0 /);
  await page.keyboard.press('p');
  const remaining = await page.getByTestId('spora-time').textContent();
  await page.clock.fastForward(65000);
  await expect(page.getByTestId('spora-time')).toHaveText(remaining!);
  await page.keyboard.press('p');
  await page.clock.fastForward(60000);
  await expect(page.getByRole('heading', { name: 'Loop complete' })).toBeVisible();
});

test.describe('mobile', () => {
  test.use({ viewport: { width: 320, height: 700 }, hasTouch: true });
  test('plays in Finnish with touch controls', async ({ page }) => {
    await page.goto('/fi/spora');
    await page.getByRole('button', { name: 'Eira', exact: true }).tap();
    await page.getByRole('button', { name: 'Tauko', exact: true }).tap();
    await page.getByRole('button', { name: 'Jatka', exact: true }).tap();
    await page.getByRole('button', { name: 'Siirry loppuun' }).tap();
    await expect(page.getByRole('heading', { name: 'Kierros ohi' })).toBeVisible();
    expect(
      await page
        .locator('app-spora-page section')
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBe(true);
  });
});

test('finishes ten loops, reopens the final results and replaces the last route', async ({
  page,
}) => {
  await page.goto('/spora');
  for (let i = 1; i <= 10; i++) {
    await page.locator('app-spora-network button').first().click();
    await page.getByRole('button', { name: 'Skip to end' }).click();
    if (i < 10) await page.getByRole('button', { name: 'Start next loop' }).click();
  }
  await expect(page.getByRole('heading', { name: 'Daybreak in Helsinki' })).toBeVisible();
  const score = await page.getByTestId('spora-score').textContent();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Daybreak in Helsinki' })).toBeVisible();
  await expect(page.getByTestId('spora-score')).toHaveText(score!);
  await page.getByRole('button', { name: '10', exact: true }).click();
  await page.getByRole('button', { name: 'Rewind' }).click();
  await expect(page.getByRole('heading', { name: 'Asema' })).toBeVisible();
  await page.locator('app-spora-network button').last().click();
  await page.getByRole('button', { name: 'Skip to end' }).click();
  await expect(page.getByRole('heading', { name: 'Daybreak in Helsinki' })).toBeVisible();
});
