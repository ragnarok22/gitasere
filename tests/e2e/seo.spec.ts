import { expect, type Page, test } from '@playwright/test';

const logoPath = '/gitasere-logo.svg';

test.use({ javaScriptEnabled: false, userAgent: 'Twitterbot/1.0' });

async function socialImage(page: Page) {
  const image = page.locator('head meta[property="og:image"]');
  await expect(image).toHaveAttribute('content', /^https?:\/\//);
  const url = new URL((await image.getAttribute('content')) ?? '');
  const response = await page.request.get(`${url.pathname}${url.search}`);
  expect(response.ok()).toBe(true);
  expect(response.headers()['content-type']).toBe('image/png');
  return url;
}

test('publishes the homepage in HTML and the sitemap', async ({ page }) => {
  await page.goto('/?source=example');
  await expect(page).toHaveTitle('Resumen anual de GitHub en video | GitAsere');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Tu resumen anual de GitHub en video',
  );
  await expect(page.locator('head meta[name="description"]')).toHaveAttribute(
    'content',
    /GitHub Wrapped en español/,
  );

  const canonical = page.locator('head link[rel="canonical"]');
  await expect(canonical).toHaveAttribute('href', /^https?:\/\/[^/?#]+\/?$/);
  const homeUrl = new URL((await canonical.getAttribute('href')) ?? '').href;
  const [robots, sitemap] = await Promise.all([
    page.request.get('/robots.txt'),
    page.request.get('/sitemap.xml'),
  ]);
  expect(robots.ok()).toBe(true);
  expect(await robots.text()).toContain(`Sitemap: ${homeUrl}sitemap.xml`);
  expect(sitemap.ok()).toBe(true);
  expect((await sitemap.text()).match(/<loc>[^<]+<\/loc>/g)).toEqual([`<loc>${homeUrl}</loc>`]);

  const image = await socialImage(page);
  await expect(page.locator('head meta[name="twitter:image"]')).toHaveAttribute(
    'content',
    image.href,
  );
  const svgIcon = page.locator('head link[rel="icon"][type="image/svg+xml"]');
  await expect(svgIcon).toHaveAttribute('href', logoPath);
  const favicon = page.locator('head link[rel="icon"][type="image/x-icon"]');
  await expect(favicon).toHaveAttribute('href', '/favicon.ico');
  const appleIcon = page.locator('head link[rel="apple-touch-icon"]');
  await expect(appleIcon).toHaveAttribute('href', '/apple-touch-icon.png');
  await expect(appleIcon).toHaveAttribute('sizes', '180x180');
  await expect(page.locator(`img[src="${logoPath}"]`)).toBeVisible();
  const [logoResponse, faviconResponse, appleResponse] = await Promise.all([
    page.request.get(logoPath),
    page.request.get('/favicon.ico'),
    page.request.get('/apple-touch-icon.png'),
  ]);
  await expect(logoResponse).toBeOK();
  expect(logoResponse.headers()['content-type']).toContain('image/svg+xml');
  await expect(faviconResponse).toBeOK();
  await expect(appleResponse).toBeOK();
  expect(appleResponse.headers()['content-type']).toContain('image/png');
});

test('keeps shared summaries out of search results', async ({ page }) => {
  await page.goto('/u/quiet?render=server');
  await expect(page).toHaveTitle('El año de @quiet en GitHub | GitAsere');
  await expect(page.getByRole('link', { name: 'GitAsere' }).locator('img')).toHaveAttribute(
    'src',
    logoPath,
  );
  await expect(page.locator('head meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await expect(page.locator('head meta[property="og:url"]')).toHaveAttribute(
    'content',
    /^https?:\/\/[^/]+\/u\/quiet$/,
  );
  const image = await socialImage(page);
  expect(image.pathname).toBe('/u/quiet/opengraph-image');

  const invalid = await page.goto('/u/%25');
  expect(invalid?.ok()).toBe(true);
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.locator('head meta[name="robots"]')).toHaveAttribute('content', 'noindex');
});
