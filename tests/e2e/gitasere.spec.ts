import { execFileSync } from 'node:child_process';
import { expect, type Page, test } from '@playwright/test';

async function search(page: Page, username: string) {
  await page.goto('/');
  await page.getByLabel('Tu username de GitHub').fill(username);
  await page.getByRole('button', { name: '¡Dale, asere!' }).click();
}

/** Creates the video from the UI, downloads it and checks the real file. */
async function createAndVerify(page: Page, username: string) {
  const downloading = page.waitForEvent('download', { timeout: 4 * 60_000 });
  await page.getByRole('button', { name: 'Crear mi video' }).click();
  const download = await downloading;
  const year = /este fue tu (\d{4})/.exec(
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
  await expect(stats.locator('div', { hasText: 'Commits públicos' }).locator('dd')).toHaveText('3');
  await expect(stats).not.toContainText('secret');
});

test('handles a user with no activity', async ({ page }) => {
  await search(page, 'idle');
  const stats = page.getByRole('region', { name: 'Las cifras' });
  await expect(stats.locator('div', { hasText: 'Commits públicos' }).locator('dd')).toHaveText('0');
  await expect(page.getByRole('button', { name: 'Crear mi video' })).toBeVisible();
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
