/** Open-Meteo geocoding API (https://open-meteo.com/en/docs/geocoding-api). */
export interface GeocodingResponse {
  /** Missing when nothing matches the query. */
  results?: GeocodingResult[];
}

export interface GeocodingResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  country_code?: string;
  /** First-level administrative area (state, department, province). Not always present. */
  admin1?: string;
}

/** Open-Meteo forecast API (https://open-meteo.com/en/docs), requested with `current` and `daily`. */
export interface ForecastResponse {
  timezone: string;
  current: {
    time: string;
    temperature_2m: number;
    weather_code: number;
    is_day: 0 | 1;
  };
  daily: {
    /** Local dates without time, e.g. "2026-11-30". */
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
  };
}

export interface City {
  id: number;
  name: string;
  /** "Atlántico, Colombia": region and country, whichever exist. */
  region: string;
  latitude: number;
  longitude: number;
}

export interface DayForecast {
  /** Local date, "YYYY-MM-DD". */
  date: string;
  max: number;
  min: number;
  weatherCode: number;
}

export interface Forecast {
  current: {
    temperature: number;
    weatherCode: number;
    isDay: boolean;
  };
  today: DayForecast;
  nextDays: DayForecast[];
}
