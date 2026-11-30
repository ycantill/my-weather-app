import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GEOCODING_URL, GeocodingService } from './geocoding.service';

describe('GeocodingService', () => {
  let service: GeocodingService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(GeocodingService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('maps results to cities', async () => {
    const result = firstValueFrom(service.search('Barranquilla'));
    http.expectOne((r) => r.url === GEOCODING_URL).flush({
      results: [{ id: 3689147, name: 'Barranquilla', admin1: 'Atlántico', country: 'Colombia', latitude: 10.97, longitude: -74.78 }],
    });
    expect(await result).toEqual([
      { id: 3689147, name: 'Barranquilla', region: 'Atlántico, Colombia', latitude: 10.97, longitude: -74.78 },
    ]);
  });

  it('returns an empty list when nothing matches (the API omits `results`)', async () => {
    const result = firstValueFrom(service.search('xqzqxq'));
    http.expectOne((r) => r.url === GEOCODING_URL).flush({ generationtime_ms: 0.08 });
    expect(await result).toEqual([]);
  });

  it('encodes the city name in the query string', () => {
    service.search('Saint & Louis').subscribe();
    const request = http.expectOne((r) => r.url === GEOCODING_URL);
    expect(request.request.params.get('name')).toBe('Saint & Louis');
    expect(request.request.urlWithParams).toContain('name=Saint%20%26%20Louis');
    request.flush({});
  });
});
