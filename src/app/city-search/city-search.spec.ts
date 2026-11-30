import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { MatAutocompleteHarness } from '@angular/material/autocomplete/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GEOCODING_URL } from '../weather/geocoding.service';
import { City } from '../weather/weather.models';
import { CitySearch } from './city-search';

const barranquilla = { id: 3689147, name: 'Barranquilla', admin1: 'Atlántico', country: 'Colombia', latitude: 10.97, longitude: -74.78 };

describe('CitySearch', () => {
  let fixture: ComponentFixture<CitySearch>;
  let backend: HttpTestingController;
  let autocomplete: MatAutocompleteHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    fixture = TestBed.createComponent(CitySearch);
    backend = TestBed.inject(HttpTestingController);
    autocomplete = await TestbedHarnessEnvironment.loader(fixture).getHarness(MatAutocompleteHarness);
  });

  afterEach(() => backend.verify());

  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';
  // The options live in the overlay, outside the component. jsdom doesn't report the
  // panel as open, so the tests read the options from the DOM; the E2E tests open it
  // in a real browser.
  const options = () => [...document.querySelectorAll<HTMLElement>('mat-option')];

  /** Types and waits for the debounce, then answers the request for `term`. */
  async function type(value: string) {
    await autocomplete.clear();
    await autocomplete.enterText(value);
    await new Promise((r) => setTimeout(r, 350));
    // Starts the request. Without zone.js, whenStable() would wait for it to be answered.
    TestBed.tick();
  }

  function answer(term: string, body: object | 'error') {
    const request = backend.expectOne((r) => r.url === GEOCODING_URL && r.params.get('name') === term);
    if (body === 'error') request.flush('down', { status: 503, statusText: 'Unavailable' });
    else request.flush(body);
  }

  it('searches after a pause and emits the city that is picked', async () => {
    const picked = vi.fn<(city: City) => void>();
    fixture.componentInstance.citySelected.subscribe(picked);
    await type('Barranquilla');
    answer('Barranquilla', { results: [barranquilla] });
    await fixture.whenStable();

    expect(options()[0].textContent).toContain('Atlántico, Colombia');
    options()[0].click();
    await fixture.whenStable();
    expect(picked).toHaveBeenCalledWith(expect.objectContaining({ id: 3689147, name: 'Barranquilla' }));
    expect(await autocomplete.getValue()).toBe('Barranquilla');
  });

  it('keeps working after a city that does not exist (the 2022 version stopped searching)', async () => {
    await type('xqzqxq');
    answer('xqzqxq', { generationtime_ms: 0.08 });
    await fixture.whenStable();
    expect(text()).toContain('No cities found');

    await type('Barranquilla');
    answer('Barranquilla', { results: [barranquilla] });
    await fixture.whenStable();
    expect(options()).toHaveLength(1);
  });

  it('keeps working after a network error', async () => {
    await type('Bogota');
    answer('Bogota', 'error');
    await fixture.whenStable();
    expect(text()).toContain("Couldn't reach the city search");

    await type('Barranquilla');
    answer('Barranquilla', { results: [barranquilla] });
    await fixture.whenStable();
    expect(text()).not.toContain("Couldn't reach");
    expect(options()).toHaveLength(1);
  });

  it('does not search one letter or text with numbers', async () => {
    await type('B');
    await type('Bogota 2');
    expect(text()).toContain("can't have numbers");
    // backend.verify() in afterEach proves no request was made.
  });
});
