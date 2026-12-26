import { expect, test } from './tmdb';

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
