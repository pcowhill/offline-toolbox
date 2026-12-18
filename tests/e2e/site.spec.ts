import { expect, test } from './fixtures';

test.describe('Site layout', () => {
  test('the site root opens PDF Toolbox directly, using relative paths only', async ({
    page,
    baseURL,
    network,
  }) => {
    await page.goto('./');
    await expect(page).toHaveTitle('PDF Toolbox');
    await expect(page.getByRole('heading', { name: 'PDF Toolbox' })).toBeVisible();
    await expect(page.getByTestId('welcome')).toBeVisible();
    // There is no launcher any more, so there is no "back to the toolbox" link.
    await expect(page.getByTestId('home-link')).toHaveCount(0);

    // Every request stayed under the site's own base path (no root-absolute asset URLs).
    const prefix = new URL(baseURL!);
    for (const url of network.requests.filter((u) => u.startsWith('http'))) {
      expect(url.startsWith(prefix.origin + prefix.pathname), url).toBe(true);
    }
  });

  for (const oldPath of ['pdf-toolbox/', 'pdf-toolbox']) {
    test(`the old ${oldPath} address redirects to the site root`, async ({ page, baseURL }) => {
      await page.goto(`${baseURL}${oldPath}`);
      await expect(page).toHaveURL(baseURL!);
      await expect(page.getByTestId('welcome')).toBeVisible();
    });
  }

  test('the archived API Workbench is not deployed', async ({ page, baseURL, network }) => {
    network.allowConsoleError(/status of 404/);
    const response = await page.goto(`${baseURL}api-workbench/`);
    expect(response?.status()).toBe(404);
  });

  test('the theme preference persists across visits', async ({ page }) => {
    await page.goto('./');
    const html = page.locator('html');
    const toggle = page.getByTitle(/click to change/);
    await toggle.click(); // system → light
    await toggle.click(); // light → dark
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await page.reload();
    await expect(html).toHaveAttribute('data-theme', 'dark');
  });
});
