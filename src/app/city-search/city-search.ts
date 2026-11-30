import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatAutocompleteModule, MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { debounceTime, distinctUntilChanged, map } from 'rxjs';
import { GeocodingService } from '../weather/geocoding.service';
import { City } from '../weather/weather.models';

/** Shortest text worth searching. */
const MIN_LENGTH = 2;

@Component({
  selector: 'app-city-search',
  imports: [ReactiveFormsModule, MatAutocompleteModule, MatFormFieldModule, MatInputModule],
  templateUrl: './city-search.html',
  styleUrl: './city-search.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CitySearch {
  private readonly geocoding = inject(GeocodingService);

  readonly citySelected = output<City>();

  /** Holds the typed text, or the City once one is picked from the list. */
  protected readonly search = new FormControl<string | City>('', {
    nonNullable: true,
    validators: [Validators.pattern(/^[^\d]*$/)],
  });

  /** The text to search, once the person stops typing for 300 ms. */
  private readonly term = toSignal(
    this.search.valueChanges.pipe(
      map((value) => (typeof value === 'string' ? value.trim() : '')),
      debounceTime(300),
      distinctUntilChanged(),
    ),
    { initialValue: '' },
  );

  protected readonly hasDigits = computed(() => /\d/.test(this.term()));

  /**
   * Matching cities. Without params (too short or invalid) the resource stays idle;
   * a new term cancels the request in flight. A failed search shows an error and
   * the next keystroke searches again: the stream never dies.
   */
  protected readonly cities = rxResource({
    params: () => {
      const term = this.term();
      return term.length >= MIN_LENGTH && !this.hasDigits() ? term : undefined;
    },
    stream: ({ params }) => this.geocoding.search(params),
  });

  /**
   * The cities to list. `value()` throws while the resource is in an error state,
   * so it is only read through `hasValue()`.
   */
  protected readonly found = computed(() => (this.cities.hasValue() ? this.cities.value() : undefined));

  /** What screen readers hear after each search. */
  protected readonly status = computed(() => {
    if (this.cities.isLoading()) return 'Searching…';
    const found = this.found();
    if (!found) return '';
    if (found.length === 0) return `No cities found for "${this.term()}".`;
    return found.length === 1 ? '1 city found.' : `${found.length} cities found.`;
  });

  protected readonly displayCity = (value: string | City | null): string =>
    typeof value === 'string' || !value ? (value ?? '') : value.name;

  protected select(event: MatAutocompleteSelectedEvent): void {
    this.citySelected.emit(event.option.value as City);
  }
}
