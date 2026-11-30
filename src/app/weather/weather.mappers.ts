import { City, DayForecast, Forecast, ForecastResponse, GeocodingResult } from './weather.models';

export function toCity(result: GeocodingResult): City {
  return {
    id: result.id,
    name: result.name,
    region: [result.admin1, result.country].filter(Boolean).join(', '),
    latitude: result.latitude,
    longitude: result.longitude,
  };
}

/** Today's numbers plus the next `days` days. */
export function toForecast(response: ForecastResponse, days: number): Forecast {
  const { current, daily } = response;
  const day = (i: number): DayForecast => ({
    date: daily.time[i],
    max: Math.round(daily.temperature_2m_max[i]),
    min: Math.round(daily.temperature_2m_min[i]),
    weatherCode: daily.weather_code[i],
  });
  const available = Math.min(days, daily.time.length - 1);
  return {
    current: {
      temperature: Math.round(current.temperature_2m),
      weatherCode: current.weather_code,
      isDay: current.is_day === 1,
    },
    today: day(0),
    nextDays: Array.from({ length: Math.max(available, 0) }, (_, i) => day(i + 1)),
  };
}

/**
 * The weekday of a date-only string ("2026-11-30" → "Monday"). `new Date("2026-11-30")`
 * is midnight UTC, which is still the previous day anywhere west of Greenwich, so the
 * date is read as UTC and formatted as UTC.
 */
export function weekday(date: string, locale = 'en-US'): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString(locale, { weekday: 'long', timeZone: 'UTC' });
}
