import { test, expect } from './api-mocks';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('cookie-consent', 'accepted'));
});

test('move, pick up a key, freeze shadows and descend into a new floor', async ({ page }) => {
  await page.goto('/ascii-abyss');
  await page.getByRole('button', { name: 'Down', exact: true }).click();
  await page.keyboard.press('ArrowRight');
  for (let i = 0; i < 6; i++) await page.keyboard.press('s');
  await expect(page.getByTestId('key')).toHaveText('1 / 1');
  await expect(page.getByRole('status').filter({ hasText: 'Key found' })).toBeVisible();
  for (const key of 'ddddfdddssddddddddddwwdd') await page.keyboard.press(key);
  await expect(page.getByTestId('floor')).toHaveText('2 / 3');
  await expect(page.getByTestId('key')).toHaveText('0 / 1');
  await expect(page.getByRole('button', { name: 'Lantern' })).toBeEnabled();
});

test('Explore keeps keyboard input and a retry restores the same dungeon', async ({ page }) => {
  await page.goto('/ascii-abyss');
  await page.getByRole('button', { name: 'New dungeon' }).click();
  const map = page.getByRole('img', { name: /Dungeon map/ });
  const before = await map.textContent();
  await expect(page.getByText('Dungeon #13', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  await page.keyboard.type('wasdf');
  await page.getByRole('dialog').getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.getByTestId('turn')).toHaveText('0');
  await expect(page.getByRole('button', { name: 'Lantern' })).toBeEnabled();
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByTestId('turn')).toHaveText('1');
  await page.getByRole('button', { name: 'Retry this dungeon' }).click();
  await expect(page.getByTestId('turn')).toHaveText('0');
  expect(await map.textContent()).toEqual(before);
});

test.describe('Finnish touch controls', () => {
  test.use({ viewport: { width: 320, height: 740 }, hasTouch: true });
  test('light protects the player for six steps and walls cost no turn', async ({ page }) => {
    await page.goto('/fi/ascii-abyss');
    const torch = page.getByRole('button', { name: 'Lyhty', exact: true });
    await torch.tap();
    await expect(torch).toHaveText('6');
    const up = page.getByRole('button', { name: 'Ylös', exact: true });
    await up.tap();
    await up.tap();
    await expect(page.getByTestId('turn')).toHaveText('1');
    await expect(torch).toHaveText('5');
    await expect(page.getByRole('status').filter({ hasText: 'Kallioseinämä' })).toBeVisible();
    const map = page.getByRole('img', { name: /Luolaston kartta/ });
    expect(await map.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  });
});
