import { chromium } from '@playwright/test';

const browser = await chromium.launch();
const page = await browser.newPage({ acceptDownloads: true });
for (const user of ['ragnarok22', 'KirinDave', 'ivey']) {
  await page.goto(`http://localhost:3100/u/${user}`);
  const download = page.waitForEvent('download', { timeout: 280000 });
  await page.getByRole('button', { name: 'Crear mi video' }).click({ timeout: 90000 });
  await (await download).saveAs(`tmp/real/${user}.mp4`);
}
await browser.close();
