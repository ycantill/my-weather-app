import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { weatherFor } from '../weather/weather-codes';
import { weekday } from '../weather/weather.mappers';
import { City, Forecast } from '../weather/weather.models';

@Component({
  selector: 'app-forecast-card',
  templateUrl: './forecast-card.html',
  styleUrl: './forecast-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ForecastCard {
  readonly city = input.required<City>();
  readonly forecast = input.required<Forecast>();

  protected readonly now = computed(() => {
    const { current, today } = this.forecast();
    return { ...current, ...weatherFor(current.weatherCode, current.isDay), max: today.max, min: today.min };
  });

  protected readonly nextDays = computed(() =>
    this.forecast().nextDays.map((day) => ({ ...day, ...weatherFor(day.weatherCode), weekday: weekday(day.date) })),
  );
}
