import { readFile } from 'node:fs/promises';
import { entry, expect, readStore, seed, test } from './tmdb';

test('favourites from the original app are carried over', async ({ page }) => {
  await seed(page, { favorites: [
    { id: 2, title: 'Movie 2', poster_path: '/poster2.jpg', release_date: '2014-11-05', genres: [{ id: 18 }] },
    { id: 1, title: 'Movie 1', poster_path: '/poster1.jpg', release_date: '1999-03-31', genre_ids: [28] },
  ] });
  await page.goto('/favorites');
  await expect(page).toHaveURL(/shelf=favourite/);
  await expect(page.locator('main article h3')).toHaveText(['Movie 2', 'Movie 1']);
  expect(await page.evaluate(() => localStorage.getItem('favorites'))).toBeNull();
});

test('stats add up runtimes and ratings', async ({ page }) => {
  await seed(page, { 'scenehunt:library': {
    'movie:1': entry(1, { watched: 1, rating: 8 }), 'movie:2': entry(2, { watched: 2, rating: 9 }),
  } });
  await page.goto('/library?shelf=stats');
  await expect(page.getByText('4h', { exact: true })).toBeVisible();
  await expect(page.getByText('8.5', { exact: true })).toBeVisible();
});

test('likes lead to recommendations', async ({ page }) => {
  await seed(page, { 'scenehunt:library': { 'movie:1': entry(1, { favourite: 1 }) } });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Because you liked Movie 1' })).toBeVisible();
});

test('library survives export, delete and import', async ({ page }) => {
  await seed(page, { 'scenehunt:library': { 'movie:1': entry(1, { favourite: 1 }), 'movie:2': entry(2, { watchlist: 2 }) } });
  await page.goto('/settings');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export JSON' }).click()]);
  const backup = await readFile(await download.path());

  await page.getByRole('button', { name: 'Delete library' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete library' }).click();
  expect(await readStore(page, 'library')).toEqual({});

  const file = page.getByLabel('Library file');
  await file.setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') });
  await expect(page.getByText('not a SceneHunt library export')).toBeVisible();

  await file.setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: backup });
  await page.getByRole('button', { name: 'Merge' }).click();
  expect(Object.keys(await readStore(page, 'library')).sort()).toEqual(['movie:1', 'movie:2']);
});
