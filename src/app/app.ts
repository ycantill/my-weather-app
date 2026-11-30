import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { CitySearch } from './city-search/city-search';
import { ForecastCard } from './forecast-card/forecast-card';
import { forecastResource } from './weather/forecast';
import { City } from './weather/weather.models';

@Component({
  selector: 'app-root',
  imports: [CitySearch, ForecastCard, MatButtonModule, MatProgressBarModule],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly city = signal<City | undefined>(undefined);
  /** Refetches whenever `city` changes. */
  protected readonly forecast = forecastResource(this.city);
}
