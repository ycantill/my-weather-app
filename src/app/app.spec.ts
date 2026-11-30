import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from './app';
import { FORECAST_URL } from './weather/forecast';
import { City, ForecastResponse } from './weather/weather.models';

const city: City = { id: 1, name: 'Barranquilla', region: 'Atlántico, Colombia', latitude: 10.97, longitude: -74.78 };
const response: ForecastResponse = {
  timezone: 'America/Bogota',
  current: { time: '2026-11-30T11:30', temperature_2m: 32.9, weather_code: 1, is_day: 1 },
  daily: {
    time: ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03'],
    weather_code: [3, 53, 61, 95],
    temperature_2m_max: [33, 31.6, 32.4, 30.2],
    temperature_2m_min: [27.4, 26.7, 26.2, 25.3],
  },
};

describe('App', () => {
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  async function pick() {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    fixture.debugElement.query((d) => d.name === 'app-city-search').triggerEventHandler('citySelected', city);
    // Without zone.js, whenStable() waits for pending HTTP requests: tick() renders and
    // starts the request, and the test answers it before waiting for stability.
    TestBed.tick();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('asks for the forecast of the picked city and shows it', async () => {
    const { fixture, el } = await pick();
    const request = backend.expectOne((r) => r.url === FORECAST_URL);
    expect(request.request.params.get('latitude')).toBe('10.97');
    expect(request.request.params.get('forecast_days')).toBe('4');
    expect(el.querySelector('mat-progress-bar')).not.toBeNull();

    request.flush(response);
    await fixture.whenStable();
    expect(el.querySelector('app-forecast-card .temperature')?.textContent).toBe('33°C');
    expect(el.querySelector('mat-progress-bar')).toBeNull();
  });

  it('shows an error with a retry that asks again', async () => {
    const { fixture, el } = await pick();
    backend.expectOne((r) => r.url === FORECAST_URL).flush('down', { status: 500, statusText: 'Server error' });
    await fixture.whenStable();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain("Couldn't load the weather for Barranquilla");

    el.querySelector<HTMLButtonElement>('[role="alert"] button')!.click();
    TestBed.tick();
    backend.expectOne((r) => r.url === FORECAST_URL).flush(response);
    await fixture.whenStable();
    expect(el.querySelector('[role="alert"]')).toBeNull();
    expect(el.querySelector('app-forecast-card')).not.toBeNull();
  });
});
