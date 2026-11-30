import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const GEOCODING = 'https://geocoding-api.open-meteo.com/v1/search**';
const FORECAST = 'https://api.open-meteo.com/v1/forecast**';
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const barranquilla = { id: 3689147, name: 'Barranquilla', admin1: 'Atlántico', country: 'Colombia', latitude: 10.97, longitude: -74.78 };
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

/** Open-Meteo, simulated: the tests don't depend on the real weather or the network. */
async function mockApis(page: Page, options: { forecastFails?: number } = {}) {
  await page.route(GEOCODING, (route) => {
    const name = new URL(route.request().url()).searchParams.get('name') ?? '';
    const results = 'barranquilla'.startsWith(name.toLowerCase()) ? [barranquilla] : undefined;
    return route.fulfill({ json: { generationtime_ms: 0.1, ...(results && { results }) } });
  });
  let failures = options.forecastFails ?? 0;
  await page.route(FORECAST, (route) =>
    failures-- > 0 ? route.fulfill({ status: 503, body: 'down' }) : route.fulfill({ json: forecast }),
  );
}

const searchBox = (page: Page) => page.getByRole('combobox', { name: 'Search for a city' });

test.describe('with simulated APIs', () => {
  // The service worker would answer the API requests itself; Playwright mocks need them to reach the page.
  test.use({ serviceWorkers: 'block' });

  test('search a city, pick it and see its weather', async ({ page }) => {
    await mockApis(page);
    await page.goto('/');
    await searchBox(page).fill('Barranq');
    await page.getByRole('option', { name: /Barranquilla.*Atlántico, Colombia/ }).click();

    const card = page.getByRole('article', { name: /Barranquilla/ });
    await expect(card.locator('.temperature')).toHaveText('33°C');
    await expect(card).toContainText('Mainly clear');
    // Dates are local: in Bogotá (UTC-5) 2026-12-01 is a Tuesday, not Monday.
    await expect(card.locator('.weekday')).toHaveText(['Tuesday', 'Wednesday', 'Thursday']);
  });

  test('works with the keyboard only', async ({ page }) => {
    await mockApis(page);
    await page.goto('/');
    await searchBox(page).pressSequentially('Barranq');
    await expect(page.getByRole('option')).toHaveCount(1);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('article', { name: /Barranquilla/ })).toBeVisible();
  });

  test('keeps searching after a city that does not exist (the 2022 version stopped)', async ({ page }) => {
    await mockApis(page);
    await page.goto('/');
    await searchBox(page).fill('xqzqxq');
    await expect(page.locator('mat-hint')).toContainText('No cities found');
    await searchBox(page).fill('Barranq');
    await expect(page.getByRole('option')).toHaveCount(1);
  });

  test('shows an error and retries the forecast', async ({ page }) => {
    await mockApis(page, { forecastFails: 1 });
    await page.goto('/');
    await searchBox(page).fill('Barranq');
    await page.getByRole('option').first().click();
    const alert = page.getByRole('alert');
    await expect(alert).toContainText("Couldn't load the weather for Barranquilla");
    await alert.getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByRole('article', { name: /Barranquilla/ })).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
  });

  test('has no accessibility violations (WCAG 2.2 AA)', async ({ page }) => {
    await mockApis(page);
    await page.goto('/');
    expect((await new AxeBuilder({ page }).withTags(WCAG).analyze()).violations.map((v) => v.id)).toEqual([]);
    await searchBox(page).fill('Barranq');
    await page.getByRole('option').first().click();
    await expect(page.getByRole('article', { name: /Barranquilla/ })).toBeVisible();
    expect((await new AxeBuilder({ page }).withTags(WCAG).analyze()).violations.map((v) => v.id)).toEqual([]);
  });
});

test('opens without internet after the first visit (Angular service worker)', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }));
    }
  });
  // The Angular service worker takes control first and caches the app in the background:
  // wait until index.html and the scripts are really stored before going offline.
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const names = (await caches.keys()).filter((n) => n.includes(':assets:app:cache'));
          const urls = (await Promise.all(names.map(async (n) => (await caches.open(n)).keys()))).flat().map((r) => r.url);
          return urls.some((u) => u.endsWith('/index.html')) && urls.some((u) => u.endsWith('.js'));
        }),
      { timeout: 20_000 },
    )
    .toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'My Weather App' })).toBeVisible();
  await expect(searchBox(page)).toBeVisible();
});
