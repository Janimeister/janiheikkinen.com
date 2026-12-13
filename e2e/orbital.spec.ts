import { test, expect } from './api-mocks';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('cookie-consent', 'accepted'));
});

test('fine tuning predicts the flight, Explore pauses it and stars survive reload', async ({
  page,
}) => {
  await page.clock.install();
  await page.goto('/orbital');
  await page.getByRole('checkbox', { name: 'Preview full path' }).check();
  await expect(page.getByText(/Forecast .*Out of bounds/)).toBeVisible();
  await page.getByRole('button', { name: 'Decrease Angle' }).click();
  for (let i = 0; i < 4; i++) await page.locator('#angle').press('ArrowLeft');
  await expect(page.locator('#angle')).toHaveValue('26');
  await expect(page.getByText(/Forecast .*Station reached/)).toBeVisible();
  await page.getByRole('button', { name: 'Launch satellite' }).click();
  await page.clock.fastForward(1100);
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Flight paused' })).toBeVisible();
  const time = page.getByTestId('orbital-time');
  const held = await time.textContent();
  expect(held).not.toBe('0.0 s');
  await page.clock.fastForward(20000);
  await expect(time).toHaveText(held!);
  await page.getByRole('button', { name: 'Resume' }).click();
  await page.clock.fastForward(5000);
  await expect(page.getByRole('heading', { name: 'Station reached!' })).toBeVisible();
  await expect(page.getByTestId('orbital-gates')).toHaveText('1 / 1');
  await page.reload();
  await expect(page.getByRole('button', { name: /First light.*3 of 3 stars/ })).toBeVisible();
});

test('a miss leaves a trace, and changing missions clears the trace and hint', async ({ page }) => {
  await page.goto('/orbital');
  await page.getByRole('button', { name: 'Launch satellite' }).click();
  await page.getByRole('button', { name: 'Skip to result' }).click();
  await expect(page.getByRole('heading', { name: 'Out of bounds' })).toBeVisible();
  await page.getByRole('button', { name: 'Adjust launch' }).click();
  await expect(page.getByText('Last flight', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Show a working launch' }).click();
  await expect(page.getByText('Angle 26° · Speed 175')).toBeVisible();
  await page.getByRole('button', { name: /Moon swing/ }).click();
  await expect(page.getByText('Last flight', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Show a working launch' })).toHaveAttribute(
    'aria-expanded',
    'false',
  );
  await expect(page.locator('#angle')).toHaveValue('34');
});

test('all six missions are playable for 18 stars', async ({ page }) => {
  await page.goto('/orbital');
  const launches = [
    [36, 128],
    [-59, 116],
    [48, 82],
    [59, 81],
    [84, 111],
    [-60, 125],
  ];
  for (const [index, [angle, speed]] of launches.entries()) {
    if (index > 0) await page.getByRole('button', { name: 'Next mission' }).click();
    await expect(page.getByText(new RegExp('Mission 0' + (index + 1)))).toBeVisible();
    await page.locator('#angle').fill(String(angle));
    await page.locator('#speed').fill(String(speed));
    await page.getByRole('button', { name: 'Launch satellite' }).click();
    await page.getByRole('button', { name: 'Skip to result' }).click();
    await expect(page.getByRole('heading', { name: 'Station reached!' })).toBeVisible();
  }
  await expect(page.getByText('All six missions complete!')).toBeVisible();
  await expect(page.getByText('★ 18 / 18')).toBeVisible();
});

test.describe('Finnish touch controls', () => {
  test.use({ viewport: { width: 320, height: 700 }, hasTouch: true });
  test('tap to aim and return to the same plan after pausing', async ({ page }) => {
    await page.goto('/fi/orbital');
    const chart = page.getByRole('img', { name: /Ensivalo/ });
    await chart.tap({ position: { x: 75, y: 106 } });
    const angle = page.locator('#angle');
    await expect(angle).not.toHaveValue('31');
    const value = await angle.inputValue();
    await page.getByRole('button', { name: 'Lähetä satelliitti' }).tap();
    await page.getByRole('button', { name: 'Tauko' }).tap();
    await expect(page.getByRole('button', { name: 'Jatka' })).toBeVisible();
    await page.getByRole('button', { name: 'Palaa suunnitteluun' }).tap();
    await expect(angle).toHaveValue(value);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
  });
});
