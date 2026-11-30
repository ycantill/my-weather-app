// Generates docs/screenshot.png for the README with simulated Open-Meteo data,
// so the picture doesn't depend on today's weather. Run: npm run build && npm run screenshot
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORT = 4320;
const out = new URL('../docs/screenshot.png', import.meta.url).pathname;
const dir = mkdtempSync(join(tmpdir(), 'weather-'));
const server = spawn(process.execPath, [new URL('./serve.mjs', import.meta.url).pathname, String(PORT)], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));

const cities = [
  { id: 3689147, name: 'Barranquilla', admin1: 'Atlántico', country: 'Colombia', latitude: 10.97, longitude: -74.78 },
  { id: 8872120, name: 'Barranquilla', admin1: 'Oaxaca', country: 'Mexico', latitude: 15.74, longitude: -96.46 },
  { id: 3714331, name: 'Barranquilla', admin1: 'Provincia de Coclé', country: 'Panama', latitude: 8.54, longitude: -80.17 },
];
const forecast = {
  timezone: 'America/Bogota',
  current: { time: '2026-11-30T11:30', temperature_2m: 32.9, weather_code: 1, is_day: 1 },
  daily: {
    time: ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03'],
    weather_code: [3, 53, 61, 95],
    temperature_2m_max: [33, 31.6, 32.4, 30.2],
    temperature_2m_min: [27.4, 26.7, 26.2, 25.3],
  },
};

const browser = await chromium.launch();
async function phone(name, act) {
  const context = await browser.newContext({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 2, serviceWorkers: 'block', timezoneId: 'America/Bogota' });
  const page = await context.newPage();
  await page.route('https://geocoding-api.open-meteo.com/**', (r) => r.fulfill({ json: { results: cities } }));
  await page.route('https://api.open-meteo.com/**', (r) => r.fulfill({ json: forecast }));
  await page.goto(`http://localhost:${PORT}/`);
  await page.evaluate(() => document.fonts.ready);
  await act(page);
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(dir, `${name}.png`) });
  await context.close();
}
await phone('search', async (page) => {
  await page.getByRole('combobox').pressSequentially('Barranq');
  await page.getByRole('option').first().waitFor();
});
await phone('forecast', async (page) => {
  await page.getByRole('combobox').fill('Barranq');
  await page.getByRole('option').first().click();
  await page.locator('app-forecast-card').waitFor();
});

const img = (n) => 'data:image/png;base64,' + readFileSync(join(dir, `${n}.png`)).toString('base64');
const captions = { search: 'City search with autocomplete', forecast: 'Current weather and next 3 days' };
const html = `<html><body style="margin:0;background:linear-gradient(135deg,#0d2242,#1b3d6e);font-family:system-ui;display:flex;justify-content:center;padding:36px 40px 40px">
<div style="display:flex;gap:40px">${['search', 'forecast'].map((n) => `<figure style="margin:0;text-align:center;color:#eaebee;font-size:19px"><img src="${img(n)}" style="width:330px;border-radius:30px;box-shadow:0 18px 40px rgba(0,0,0,.35);border:7px solid #111"><figcaption style="margin-top:14px">${captions[n]}</figcaption></figure>`).join('')}</div></body></html>`;
const page = await browser.newPage({ viewport: { width: 900, height: 800 }, deviceScaleFactor: 1.5 });
await page.setContent(html);
await page.setViewportSize({ width: 900, height: await page.evaluate(() => document.body.scrollHeight) });
await page.screenshot({ path: out });
await browser.close();
server.kill();
console.log(`Screenshot: ${out}`);
