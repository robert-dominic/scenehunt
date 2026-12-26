import { entry, expect, seed, test } from './tmdb';

test.use({ serviceWorkers: 'allow' });

test('the app installs, opens offline and recovers', async ({ page, context }) => {
  await seed(page, { 'scenehunt:library': { 'movie:1': entry(1, { favourite: 1 }) } });
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);

  const cdp = await context.newCDPSession(page);
  const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors');
  // Test windows are incognito, which is the only acceptable objection.
  expect(installabilityErrors.filter((e) => e.errorId !== 'in-incognito')).toEqual([]);

  // The title is saved for offline use without its page ever being opened.
  await expect.poll(() => page.evaluate(async () => (await (await caches.open('scenehunt-library')).keys()).length)).toBe(2);

  await context.setOffline(true);
  await context.route('https://*.themoviedb.org/**', (route) => route.abort('internetdisconnected'));
  await page.goto('/library?shelf=favourite');
  await expect(page.getByText('Offline. Your library still works.')).toBeVisible();
  await page.locator('main article').getByRole('link').click();
  await expect(page.getByRole('link', { name: 'Dee Director' })).toBeVisible();

  await page.goto('/browse?list=top&genre=37');
  await expect(page.getByRole('alert')).toContainText('You are offline');
  await context.unroute('https://*.themoviedb.org/**');
  await context.setOffline(false);
  await expect(page.locator('main article').first()).toBeVisible({ timeout: 15_000 });
});
