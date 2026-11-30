import { httpResource } from '@angular/common/http';
import { Signal } from '@angular/core';
import { toForecast } from './weather.mappers';
import { City, Forecast, ForecastResponse } from './weather.models';

export const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
export const FORECAST_DAYS = 3;

/**
 * The forecast for the selected city as a signal-based resource: it refetches
 * when the city changes, cancels the previous request, and exposes
 * `value()`, `isLoading()`, `error()` and `reload()` to the template.
 * Must be called in an injection context.
 */
export function forecastResource(city: Signal<City | undefined>) {
  return httpResource<Forecast>(
    () => {
      const selected = city();
      if (!selected) return undefined;
      return {
        url: FORECAST_URL,
        params: {
          latitude: selected.latitude,
          longitude: selected.longitude,
          current: 'temperature_2m,weather_code,is_day',
          daily: 'weather_code,temperature_2m_max,temperature_2m_min',
          timezone: 'auto',
          forecast_days: FORECAST_DAYS + 1,
        },
      };
    },
    { parse: (raw) => toForecast(raw as ForecastResponse, FORECAST_DAYS) },
  );
}
