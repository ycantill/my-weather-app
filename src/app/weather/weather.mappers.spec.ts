import { afterEach, describe, expect, it } from 'vitest';
import { toCity, toForecast, weekday } from './weather.mappers';
import { ForecastResponse } from './weather.models';

const response: ForecastResponse = {
  timezone: 'America/Bogota',
  current: { time: '2026-11-30T11:30', temperature_2m: 32.9, weather_code: 1, is_day: 1 },
  daily: {
    time: ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03'],
    weather_code: [3, 53, 61, 95],
    temperature_2m_max: [33.0, 31.6, 32.4, 30.2],
    temperature_2m_min: [27.4, 26.7, 26.2, 25.3],
  },
};

describe('toCity', () => {
  it('joins region and country, skipping the missing ones', () => {
    const base = { id: 1, name: 'Barranquilla', latitude: 10.97, longitude: -74.78 };
    expect(toCity({ ...base, admin1: 'Atlántico', country: 'Colombia' }).region).toBe('Atlántico, Colombia');
    expect(toCity({ ...base, country: 'Colombia' }).region).toBe('Colombia');
    expect(toCity(base).region).toBe('');
  });
});

describe('toForecast', () => {
  it('rounds temperatures and splits today from the next days', () => {
    const forecast = toForecast(response, 3);
    expect(forecast.current).toEqual({ temperature: 33, weatherCode: 1, isDay: true });
    expect(forecast.today).toEqual({ date: '2026-11-30', max: 33, min: 27, weatherCode: 3 });
    expect(forecast.nextDays.map((d) => d.date)).toEqual(['2026-12-01', '2026-12-02', '2026-12-03']);
  });

  it('never asks for more days than the API returned', () => {
    expect(toForecast(response, 6).nextDays).toHaveLength(3);
  });
});

describe('weekday', () => {
  const originalTz = process.env['TZ'];
  afterEach(() => (process.env['TZ'] = originalTz));

  it('keeps the right day west of Greenwich (the 2022 version showed the day before)', () => {
    process.env['TZ'] = 'America/Bogota';
    // The naive approach: midnight UTC is still Sunday evening in Bogotá.
    expect(new Date('2026-11-30').toLocaleDateString('en-US', { weekday: 'long' })).toBe('Sunday');
    expect(weekday('2026-11-30')).toBe('Monday');
  });

  it('and east of it', () => {
    process.env['TZ'] = 'Asia/Tokyo';
    expect(weekday('2026-11-30')).toBe('Monday');
  });
});
