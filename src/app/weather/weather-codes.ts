/**
 * WMO weather interpretation codes used by Open-Meteo, with a Material Symbols
 * icon and a description. The description is what screen readers announce
 * instead of the icon.
 */
const WEATHER_CODES: Record<number, { icon: string; description: string }> = {
  0: { icon: 'sunny', description: 'Clear sky' },
  1: { icon: 'sunny', description: 'Mainly clear' },
  2: { icon: 'partly_cloudy_day', description: 'Partly cloudy' },
  3: { icon: 'cloudy', description: 'Overcast' },
  45: { icon: 'foggy', description: 'Fog' },
  48: { icon: 'foggy', description: 'Depositing rime fog' },
  51: { icon: 'rainy_light', description: 'Light drizzle' },
  53: { icon: 'rainy_light', description: 'Drizzle' },
  55: { icon: 'rainy', description: 'Dense drizzle' },
  56: { icon: 'rainy_snow', description: 'Light freezing drizzle' },
  57: { icon: 'rainy_snow', description: 'Freezing drizzle' },
  61: { icon: 'rainy_light', description: 'Light rain' },
  63: { icon: 'rainy', description: 'Rain' },
  65: { icon: 'rainy_heavy', description: 'Heavy rain' },
  66: { icon: 'rainy_snow', description: 'Light freezing rain' },
  67: { icon: 'rainy_snow', description: 'Freezing rain' },
  71: { icon: 'weather_snowy', description: 'Light snow' },
  73: { icon: 'weather_snowy', description: 'Snow' },
  75: { icon: 'snowing_heavy', description: 'Heavy snow' },
  77: { icon: 'ac_unit', description: 'Snow grains' },
  80: { icon: 'rainy_light', description: 'Light rain showers' },
  81: { icon: 'rainy', description: 'Rain showers' },
  82: { icon: 'rainy_heavy', description: 'Violent rain showers' },
  85: { icon: 'cloudy_snowing', description: 'Snow showers' },
  86: { icon: 'cloudy_snowing', description: 'Heavy snow showers' },
  95: { icon: 'thunderstorm', description: 'Thunderstorm' },
  96: { icon: 'thunderstorm', description: 'Thunderstorm with hail' },
  99: { icon: 'thunderstorm', description: 'Thunderstorm with heavy hail' },
};

const UNKNOWN = { icon: 'help', description: 'Unknown weather' };

export function weatherFor(code: number, isDay = true): { icon: string; description: string } {
  const weather = WEATHER_CODES[code] ?? UNKNOWN;
  // At night, a clear sky shows a moon instead of a sun.
  if (!isDay && code <= 1) return { ...weather, icon: 'clear_night' };
  if (!isDay && code === 2) return { ...weather, icon: 'partly_cloudy_night' };
  return weather;
}
