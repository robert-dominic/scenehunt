import { expect, readStore, test } from './tmdb';

test('title page shows its details and leads to people', async ({ page }) => {
  await page.goto('/movie/1');
  await expect(page.getByText('2h', { exact: true })).toBeVisible();
  await expect(page.getByAltText('Streamly')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Similar titles' })).toBeVisible();
  await page.getByRole('link', { name: 'Dee Director' }).click();
  await expect(page.getByRole('heading', { name: 'Filmography' })).toBeVisible();
});

test('rating marks as watched and can be undone', async ({ page }) => {
  await page.goto('/movie/1');
  await page.getByRole('radio', { name: '8 out of 10' }).check({ force: true });
  await expect(page.getByText('Rated 8/10 and marked as watched')).toBeVisible();
  expect((await readStore(page, 'library'))['movie:1']).toMatchObject({ rating: 8 });
  await page.getByRole('button', { name: 'Undo' }).click();
  expect(await readStore(page, 'library')).toEqual({});
});

test('watching something takes it off the watchlist', async ({ page }) => {
  await page.goto('/movie/1');
  await page.getByRole('button', { name: 'Watchlist', exact: true }).click();
  await page.getByRole('button', { name: 'Watched', exact: true }).click();
  const saved = (await readStore(page, 'library'))['movie:1'];
  expect(saved.watched).toBeTruthy();
  expect(saved.watchlist).toBeUndefined();
});

test('trailer shows a spinner until the player arrives', async ({ page, context }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => { release = resolve; });
  await context.route('https://www.youtube-nocookie.com/**', async (route) => {
    await held;
    await route.fulfill({ contentType: 'text/html', body: 'player' });
  });
  await page.goto('/movie/1');
  const play = page.getByRole('button', { name: 'Play trailer' });
  await play.click();
  await expect(page.getByText('Loading trailer')).toBeVisible();
  release();
  await expect(page.getByText('Loading trailer')).toBeHidden();
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(play).toBeFocused();
});

test('alerts leave on their own, but wait while pointed at', async ({ page }) => {
  await page.goto('/movie/1');
  await page.getByRole('button', { name: 'Watchlist', exact: true }).click();
  const undo = page.getByRole('button', { name: 'Undo' });
  await undo.hover();
  await page.waitForTimeout(4600);
  await expect(undo).toBeVisible();
  await page.mouse.move(5, 5);
  await expect(undo).toHaveCount(0, { timeout: 4800 });
});
