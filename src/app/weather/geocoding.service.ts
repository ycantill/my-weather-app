import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { toCity } from './weather.mappers';
import { City, GeocodingResponse } from './weather.models';

export const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';

@Injectable({ providedIn: 'root' })
export class GeocodingService {
  private readonly http = inject(HttpClient);

  /** Cities whose name matches `name`. An empty list when nothing matches. */
  search(name: string): Observable<City[]> {
    return this.http
      // HttpParams encodes the query, so "Saint & Louis" or "São Paulo" reach the API intact.
      .get<GeocodingResponse>(GEOCODING_URL, { params: { name, count: 8, language: 'en', format: 'json' } })
      // The API omits `results` when nothing matches.
      .pipe(map((response) => (response.results ?? []).map(toCity)));
  }
}
