import { expect, test } from './tmdb';

test('home shows the spotlight and rails', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('region', { name: 'Trending spotlight' }).getByRole('heading', { name: 'Movie 1' })).toBeVisible();
  for (const name of ['Trending today', 'Popular movies', 'Top rated shows']) {
    await expect(page.getByRole('heading', { name })).toBeVisible();
  }
});

test('browse loads more on scroll and restores position on Back', async ({ page }) => {
  await page.goto('/browse?list=popular');
  const cards = page.locator('main article');
  await expect(cards.first()).toBeVisible();
  const target = page.getByRole('link', { name: /^Movie 45 / });
  await expect(async () => {
    await page.mouse.wheel(0, 2000);
    await expect(target).toBeAttached({ timeout: 300 });
  }).toPass();
  await target.scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => window.scrollY);

  await target.click();
  await expect(page.getByRole('heading', { level: 1, name: 'Movie 45' })).toBeVisible();
  await page.goBack();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeCloseTo(before, -1);
});

test('filters go to TMDB and into the URL', async ({ page }) => {
  await page.goto('/browse?list=top');
  const request = page.waitForRequest((r) => r.url().includes('with_genres=878'));
  await page.getByLabel('Genre').selectOption('878');
  expect((await request).url()).toContain('/discover/movie');
  await expect(page).toHaveURL(/genre=878/);
});

test('trending is filtered on the device', async ({ page }) => {
  await page.goto('/browse');
  await page.getByLabel('Year', { exact: true }).selectOption('1990s');
  await expect(page.getByRole('heading', { name: 'Movie 2', exact: true })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Movie 3', exact: true })).toBeVisible();
});

test('search suggests, submits by keyboard and remembers', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('main article').first()).toBeVisible();
  await page.keyboard.press('/');
  const box = page.getByRole('combobox', { name: /search/i });
  await expect(box).toBeFocused();
  await page.keyboard.type('movie');
  await expect(page.getByRole('option').first()).toContainText('Movie 1');
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('option').first()).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/search\?q=movie/);

  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(page.getByText('Recent searches')).toBeVisible();
});

test('empty searches and unknown titles explain themselves', async ({ page }) => {
  await page.goto('/search?q=nothing');
  await expect(page.getByText('Nothing found for')).toBeVisible();
  await page.goto('/movie/404');
  await expect(page.getByRole('alert')).toContainText('Nothing at this address');
  await page.goto('/not-a-page');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
});

for (const [width, height] of [[320, 568], [1366, 650], [1440, 900]] as const) {
  test(`a very long spotlight title fits at ${width}x${height}`, async ({ page, context }) => {
    const name = 'The Further Mis-Adventures of Cliff Booth';
    await context.route('**/3/trending/**', (route) => route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      json: { page: 1, total_pages: 1, total_results: 1, results: [{
        id: 1, media_type: 'movie', title: name, overview: 'A long story. '.repeat(30), poster_path: '/p.jpg', backdrop_path: '/b.jpg',
        release_date: '2026-12-01', vote_average: 8, vote_count: 500, genre_ids: [28], original_language: 'en', popularity: 1,
      }] },
    }));
    await page.setViewportSize({ width, height });
    await page.goto('/');
    const heading = page.getByRole('region', { name: 'Trending spotlight' }).getByRole('heading', { name });
    await expect(heading).toBeVisible();
    const box = await heading.evaluate((el) => {
      const size = parseFloat(getComputedStyle(el).fontSize);
      return { top: el.getBoundingClientRect().top, lines: el.scrollHeight / (size * 0.88), hidden: el.scrollHeight - el.clientHeight - size * 0.3 };
    });
    expect(box.top).toBeGreaterThan(72); // Clear of the header bar.
    expect(box.lines).toBeLessThan(3.5);
    expect(box.hidden).toBeLessThanOrEqual(0); // Nothing clamped away.
  });
}
