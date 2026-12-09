import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';

async function search(page: Page, username: string) {
  await page.goto('/');
  await page.getByLabel('Tu username de GitHub').fill(username);
  await page.getByRole('button', { name: '¡Dale, asere!' }).click();
}

/** Creates the video from the UI, downloads it and checks the real file. */
async function createAndVerify(page: Page, username: string) {
  const downloading = page.waitForEvent('download', { timeout: 4 * 60_000 });
  await page.getByRole('button', { name: 'Descargar mi peliculón' }).click();
  const download = await downloading;
  const year = /Tu (\d{4})/.exec(
    (await page.getByRole('heading', { level: 1 }).textContent()) ?? '',
  )?.[1];
  expect(download.suggestedFilename()).toBe(`gitasere-${username}-${year}.mp4`);
  const file = test.info().outputPath(download.suggestedFilename());
  await download.saveAs(file);
  execFileSync('pnpm', ['exec', 'tsx', 'scripts/verify-video.ts', file], { stdio: 'inherit' });
}

test('shows the numbers without counting private repositories', async ({ page }) => {
  await search(page, 'quiet');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('@quiet');
  const stats = page.getByRole('region', { name: 'Las cifras' });
  await expect(stats.locator('[data-stat="commits"] dd')).toHaveText('3');
  await expect(stats).not.toContainText('secret');
});

test('adds private repositories after signing in, without naming them', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Conecta tu GitHub' }).click();
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Conecta tu GitHub');
  await page.getByRole('link', { name: 'Conectar GitHub' }).click();

  const stats = page.getByRole('region', { name: 'Las cifras' });
  // 3 public commits plus 3 private ones.
  await expect(stats.locator('[data-stat="commits"] dd')).toHaveText('6');
  await expect(stats).toContainText('Repo privado');
  await page.goto('/mi-resumen?render=server');
  await createAndVerify(page, 'quiet');

  await page.getByRole('button', { name: 'Desconectar' }).click();
  await expect(page).toHaveURL('/');
  await page.goto('/mi-resumen');
  await expect(page.getByRole('link', { name: 'Conectar GitHub' })).toBeVisible();
});

test('handles a user with no activity', async ({ page }) => {
  await search(page, 'idle');
  const stats = page.getByRole('region', { name: 'Las cifras' });
  await expect(stats.locator('[data-stat="commits"] dd')).toHaveText('0');
  await expect(page.getByRole('button', { name: 'Descargar mi peliculón' })).toBeVisible();
});

for (const [username, message] of [
  ['ghost', 'No encontramos a nadie'],
  ['company', 'Eso es una organización'],
]) {
  test(`explains the error for ${username}`, async ({ page }) => {
    await search(page, username as string);
    await expect(page.getByRole('main').getByRole('alert')).toContainText(message as string);
  });
}

test('rejects an invalid username without leaving the landing page', async ({ page }) => {
  await search(page, 'not_valid');
  await expect(page.getByRole('alert').filter({ hasText: 'pinta' })).toBeVisible();
  await expect(page).toHaveURL('/');
});

test('downloads a server-rendered MP4', async ({ page }) => {
  await page.goto('/u/busy?render=server');
  await createAndVerify(page, 'busy');
});

test('downloads a browser-rendered MP4', async ({ page }) => {
  const serverRenders: string[] = [];
  page.on('request', (request) => {
    if (request.url().endsWith('/api/renders')) serverRenders.push(request.url());
  });
  await page.goto('/u/quiet');
  await createAndVerify(page, 'quiet');
  const canEncode = await page.evaluate(async () => {
    const config = { codec: 'avc1.640028', width: 1080, height: 1920 };
    return (await VideoEncoder.isConfigSupported(config)).supported;
  });
  // If the browser can encode H.264, the server must not have been used.
  if (canEncode) expect(serverRenders).toHaveLength(0);
});

test('downloads the coder card as a story-sized PNG', async ({ page }) => {
  await page.goto('/u/busy');
  const downloading = page.waitForEvent('download', { timeout: 60_000 });
  await page.getByRole('button', { name: 'Descargar mi carnet' }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toMatch(/^gitasere-carnet-busy-\d{4}\.png$/);
  const file = test.info().outputPath(download.suggestedFilename());
  await download.saveAs(file);
  const png = await readFile(file);
  expect(png.subarray(1, 4).toString()).toBe('PNG');
  // Width and height live at fixed offsets in the PNG header.
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1080, 1920]);
});

test('loads the example video only when asked, to spare slow connections', async ({ page }) => {
  const textures: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/textures/')) textures.push(request.url());
  });
  await page.goto('/', { waitUntil: 'networkidle' });
  expect(textures).toHaveLength(0);
  await page.getByRole('button', { name: 'Ver el ejemplo' }).click();
  await expect.poll(() => textures.length).toBeGreaterThan(0);
});

test.describe('before JavaScript arrives', () => {
  test.use({ javaScriptEnabled: false });

  test('the form still takes you to your year', async ({ page }) => {
    await search(page, '@quiet');
    await expect(page).toHaveURL('/u/quiet');
  });
});
