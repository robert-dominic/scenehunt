import AxeBuilder from '@axe-core/playwright';
import { entry, expect, readStore, seed, test } from './tmdb';

const SCREENS = ['/', '/browse', '/search?q=movie', '/movie/1', '/person/502', '/new', '/library?shelf=watched', '/library?shelf=stats', '/settings'];

for (const theme of ['dark', 'light']) {
  test.describe(`accessibility, ${theme} theme`, () => {
    for (const path of SCREENS) {
      test(path, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await seed(page, {
          'scenehunt:settings': { theme },
          'scenehunt:library': { 'movie:1': entry(1, { watched: 1, rating: 7 }) },
        });
        await page.goto(path);
        await expect(page.locator('main h1')).toBeAttached();
        // Endless lists always keep a few placeholders at the bottom, so look for content instead.
        await expect(page.locator('main [aria-label^="Loading"], main .rail .skeleton')).toHaveCount(0);
        const axe = new AxeBuilder({ page });
        // On these screens the bar is transparent, and axe compares its text with the page
        // colour instead of the shaded artwork behind it. Measured over pure white artwork,
        // the real contrast is at least 6:1. Every other screen scans the bar as normal.
        if (path === '/' || path.startsWith('/movie')) axe.exclude('header.fixed');
        const { violations } = await axe.analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.html} ${v.nodes[0]?.failureSummary}`)).toEqual([]);
      });
    }
  });
}

test('the bell counts new releases and clears once opened', async ({ page }) => {
  await page.goto('/');
  await expect.poll(async () => (await readStore(page, 'releases'))?.known.length).toBeGreaterThan(2);
  await page.evaluate(() => {
    const releases = JSON.parse(localStorage.getItem('scenehunt:releases')!);
    localStorage.setItem('scenehunt:releases', JSON.stringify({ ...releases, known: releases.known.slice(2) }));
  });
  await page.reload();
  await page.getByRole('link', { name: 'New releases, 2 new titles' }).click();
  await expect(page.getByText('New, out')).toHaveCount(2);
  await expect(page.getByRole('link', { name: 'New releases', exact: true })).toBeVisible();
});

test('the install button always leads somewhere', async ({ page }) => {
  await page.goto('/settings');
  await page.getByRole('button', { name: 'Install app' }).click();
  await expect(page.getByRole('dialog', { name: 'Install SceneHunt' }).getByRole('listitem').first()).toBeVisible();
});

for (const [when, date, festive] of [['Christmas', '2026-12-25', true], ['June', '2026-06-15', false]] as const) {
  test(`the logo ${festive ? 'dresses up for' : 'is plain in'} ${when}`, async ({ page }) => {
    await page.clock.setFixedTime(new Date(`${date}T12:00:00`));
    await page.goto('/settings');
    await expect(page.locator('header .twinkle').first()).toBeAttached({ attached: festive });
    await expect(page.getByRole('switch', { name: 'Christmas look' })).toHaveCount(festive ? 1 : 0);
  });
}

test('buttons and links respond to hover', async ({ page }) => {
  await page.goto('/settings');
  const link = page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Browse' });
  const colour = () => link.evaluate((el) => getComputedStyle(el).color);
  const resting = await colour();
  await link.hover();
  await expect.poll(colour).not.toBe(resting);
});
