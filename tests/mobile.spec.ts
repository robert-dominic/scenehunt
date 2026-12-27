import { expect, readStore, test } from './tmdb';

test('bottom navigation reaches every section without sideways scroll', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main' });
  for (const name of ['Browse', 'Search', 'Library', 'Settings', 'Home']) {
    await nav.getByRole('link', { name }).tap();
    await expect(nav.getByRole('link', { name })).toHaveAttribute('aria-current', 'page');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  }
});

test('a title opens from a card and goes back', async ({ page }) => {
  await page.goto('/browse');
  await page.getByRole('link', { name: /^Movie 3 / }).tap();
  await expect(page.getByRole('heading', { level: 1, name: 'Movie 3' })).toBeVisible();
  await page.getByRole('button', { name: 'Back' }).tap();
  await expect(page.getByRole('heading', { level: 1, name: 'Browse' })).toBeVisible();
});

test('alerts can be swiped away without triggering Undo', async ({ page, context }) => {
  await page.goto('/movie/1');
  const cdp = await context.newCDPSession(page);
  const undo = page.getByRole('button', { name: 'Undo' });
  const swipe = async (dx: number, dy: number) => {
    const box = (await undo.boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', points: { x: number; y: number }[]) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
    await touch('touchStart', [{ x, y }]);
    for (let i = 1; i <= 6; i++) {
      await touch('touchMove', [{ x: x + (dx * i) / 6, y: y + (dy * i) / 6 }]);
      await page.waitForTimeout(16);
    }
    await touch('touchEnd', []);
  };

  // Each press adds or removes the mark, and shows a new alert.
  const button = page.getByRole('button', { name: 'Favourite', exact: true });
  for (const [dx, dy, saved] of [[-160, 0, true], [120, 0, false], [0, 90, true]] as const) {
    await button.tap();
    await expect(undo).toBeVisible();
    await page.waitForTimeout(300); // Let it finish arriving.
    await swipe(dx, dy);
    await expect(undo).toHaveCount(0, { timeout: 1000 });
    await page.waitForTimeout(400); // Chrome drops a simulated tap that follows a swipe too closely.
    expect(Boolean((await readStore(page, 'library'))['movie:1']?.favourite)).toBe(saved);
  }
});
