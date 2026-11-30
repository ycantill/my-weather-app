import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CACHE_TTL_MS, cacheInterceptor } from './cache.interceptor';

const SEARCH = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST = 'https://api.open-meteo.com/v1/forecast';

describe('cacheInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  const get = (url: string, name: string) => firstValueFrom(http.get(url, { params: { name } }));

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([cacheInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    backend.verify();
    vi.useRealTimers();
  });

  it('answers a repeated city search from memory', async () => {
    const first = get(SEARCH, 'Bogota');
    backend.expectOne(`${SEARCH}?name=Bogota`).flush({ results: [] });
    await first;
    // No second request reaches the backend: verify() would fail otherwise.
    expect(await get(SEARCH, 'Bogota')).toEqual({ results: [] });
  });

  it('keys the cache by the full query string', async () => {
    get(SEARCH, 'Bogota');
    backend.expectOne(`${SEARCH}?name=Bogota`).flush({});
    get(SEARCH, 'Bogotá');
    backend.expectOne(`${SEARCH}?name=Bogot%C3%A1`).flush({});
  });

  it('forgets after 10 minutes', async () => {
    const first = get(SEARCH, 'Lima');
    backend.expectOne(`${SEARCH}?name=Lima`).flush({});
    await first;
    vi.advanceTimersByTime(CACHE_TTL_MS + 1);
    get(SEARCH, 'Lima');
    backend.expectOne(`${SEARCH}?name=Lima`).flush({});
  });

  it('does not keep failed responses', async () => {
    const failed = get(SEARCH, 'Quito').catch(() => 'error');
    backend.expectOne(`${SEARCH}?name=Quito`).flush('down', { status: 503, statusText: 'Unavailable' });
    expect(await failed).toBe('error');
    get(SEARCH, 'Quito');
    backend.expectOne(`${SEARCH}?name=Quito`).flush({});
  });

  it('never caches the forecast: the weather changes', async () => {
    const first = get(FORECAST, 'x');
    backend.expectOne(`${FORECAST}?name=x`).flush({});
    await first;
    get(FORECAST, 'x');
    backend.expectOne(`${FORECAST}?name=x`).flush({});
  });
});
