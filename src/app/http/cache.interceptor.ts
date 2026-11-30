import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { of, tap } from 'rxjs';

export const CACHE_TTL_MS = 10 * 60 * 1000;

/** URLs whose GET responses can be reused for a while: city names don't change. */
const CACHEABLE = ['https://geocoding-api.open-meteo.com/'];

/** In-memory responses, by URL with its query string. */
@Injectable({ providedIn: 'root' })
export class HttpResponseCache {
  private readonly entries = new Map<string, { expires: number; response: HttpResponse<unknown> }>();

  get(key: string): HttpResponse<unknown> | undefined {
    const entry = this.entries.get(key);
    if (!entry) return undefined;
    if (entry.expires <= Date.now()) {
      this.entries.delete(key);
      return undefined;
    }
    return entry.response;
  }

  set(key: string, response: HttpResponse<unknown>): void {
    this.entries.set(key, { expires: Date.now() + CACHE_TTL_MS, response });
  }

  clear(): void {
    this.entries.clear();
  }
}

/**
 * Serves repeated city searches from memory for 10 minutes. Typing "Bog",
 * deleting and typing it again, or picking a city twice, costs one request.
 * Only successful responses are stored, so a failed search is retried next time.
 */
export const cacheInterceptor: HttpInterceptorFn = (request, next) => {
  if (request.method !== 'GET' || !CACHEABLE.some((prefix) => request.url.startsWith(prefix))) {
    return next(request);
  }
  const cache = inject(HttpResponseCache);
  const key = request.urlWithParams;
  const cached = cache.get(key);
  if (cached) return of(cached.clone());
  return next(request).pipe(
    tap((event) => {
      if (event instanceof HttpResponse && event.ok) cache.set(key, event.clone());
    }),
  );
};
