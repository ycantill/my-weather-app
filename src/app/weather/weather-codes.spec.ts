import { describe, expect, it } from 'vitest';
import { weatherFor } from './weather-codes';

describe('weatherFor', () => {
  it('describes each WMO code for screen readers', () => {
    expect(weatherFor(0)).toEqual({ icon: 'sunny', description: 'Clear sky' });
    expect(weatherFor(63).description).toBe('Rain');
    expect(weatherFor(95).icon).toBe('thunderstorm');
  });

  it('shows the moon on clear nights', () => {
    expect(weatherFor(0, false).icon).toBe('clear_night');
    expect(weatherFor(2, false).icon).toBe('partly_cloudy_night');
    expect(weatherFor(63, false).icon).toBe('rainy');
  });

  it('does not break on codes it does not know', () => {
    expect(weatherFor(42)).toEqual({ icon: 'help', description: 'Unknown weather' });
  });
});
