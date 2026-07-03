// Renders assets/icon.svg to the PNG sizes the web manifest needs.
// Usage: node scripts/make-icons.mjs

import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const EXEC = process.env.GTM_CHROMIUM ?? '/opt/pw-browsers/chromium';

async function launch() {
  try {
    return await chromium.launch({ executablePath: EXEC });
  } catch {
    return chromium.launch();
  }
}

const svg = await readFile(new URL('../assets/icon.svg', import.meta.url), 'utf8');
const browser = await launch();

for (const size of [192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(
    `<style>html,body{margin:0;background:transparent}</style>` +
      svg.replace('<svg ', `<svg width="${size}" height="${size}" `)
  );
  await page.screenshot({ path: `${ROOT}assets/icon-${size}.png`, omitBackground: true });
  await page.close();
  console.log(`assets/icon-${size}.png`);
}

await browser.close();
