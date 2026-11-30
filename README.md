# My Weather App

[![CI](https://github.com/ycantill/my-weather-app/actions/workflows/ci.yml/badge.svg)](https://github.com/ycantill/my-weather-app/actions/workflows/ci.yml)
[![Live demo](https://img.shields.io/badge/demo-ycantill.github.io%2Fmy--weather--app-0d2242)](https://ycantill.github.io/my-weather-app/)
![Angular 22](https://img.shields.io/badge/Angular-22-dd0031?logo=angular)
![Zoneless](https://img.shields.io/badge/change_detection-zoneless_%2B_signals-60c1c6)
![WCAG 2.2 AA](https://img.shields.io/badge/a11y-WCAG_2.2_AA-2f5fb8)

Search for a city and see its current weather and the next three days, with
data from [Open-Meteo](https://open-meteo.com/).

**[Live demo →](https://ycantill.github.io/my-weather-app/)**

![Searching "Barranq" lists three cities named Barranquilla; picking the one in Colombia shows 33°C, mainly clear, and the forecast for Tuesday to Thursday](docs/screenshot.png)

> This started as a 2022 Angular 14 code challenge. In 2026 I rebuilt it on
> Angular 22 to show how I write Angular today, and fixed the bugs the original
> had (see [What changed](#what-changed-from-the-2022-version)).

## Architecture

```
src/app/
├── app.ts                    Holds the selected city (a signal) and the forecast resource
├── city-search/              Autocomplete: debounced search with rxResource, emits a City
├── forecast-card/            Presentational: input() signals in, markup out
├── weather/
│   ├── geocoding.service.ts  City search (Observable, used by rxResource)
│   ├── forecast.ts           forecastResource(): httpResource driven by the city signal
│   ├── weather.mappers.ts    Pure functions: API responses → domain models, weekday()
│   ├── weather-codes.ts      WMO weather codes → icon + description for screen readers
│   └── weather.models.ts     API and domain types
└── http/
    └── cache.interceptor.ts  Functional interceptor: caches city searches for 10 minutes
```

### Decisions

- **Zoneless with signals.** There is no `zone.js`. State lives in signals
  (`signal`, `computed`, `input`, `output`), so Angular updates only what
  changed, and every component uses `OnPush`.
- **Signals for state, RxJS where it shines.** Typing is a stream, so the
  search debounces with RxJS (`debounceTime`, `distinctUntilChanged`) and is
  bridged to signals with `toSignal`. Fetching uses the resource APIs:
  `rxResource` for the search and `httpResource` for the forecast. They cancel
  stale requests and expose `isLoading()`, `error()` and `reload()` to the template.
- **Errors never kill the search.** In the 2022 version a city with no results
  threw inside the stream and the search box stopped working for good. With
  resources, a failed request is just a state: the next keystroke searches again.
- **An interceptor for caching.** `cacheInterceptor` stores successful city
  searches by URL for 10 minutes. Weather forecasts are never cached, and
  failed responses aren't either.
- **Dates without the time-zone trap.** The API returns local dates such as
  `"2026-12-01"`. `new Date("2026-12-01")` is midnight UTC, which is still
  Monday evening in Colombia, so the 2022 version showed the wrong weekday in
  the Americas. `weekday()` reads and formats those dates as UTC.
- **Standalone components, `inject()`, built-in control flow** (`@if`, `@for`
  with `track`) and a functional `ApplicationConfig`. No NgModules.

## What changed from the 2022 version

| 2022 (Angular 14) | 2026 (Angular 22) |
| --- | --- |
| NgModules, constructor injection, `*ngIf`/`*ngFor`, zone.js | Standalone, `inject()`, `@if`/`@for`, zoneless + signals |
| A city with no results crashed the search for good | Empty and failed searches are states; the search keeps working |
| City name not URL-encoded ("Saint & Louis" searched "Saint ") | `HttpParams` encodes the query |
| Weekdays one day early west of Greenwich | Dates read as UTC |
| No error states | Loading bar, "no cities found", and error messages with retry |
| Unused Firebase Realtime Database setup | Removed; hosted on GitHub Pages |
| Karma + Jasmine, a few tests | Vitest (25 unit tests) and Playwright (6 E2E tests) |
| Icons without text alternatives | Every icon has a description for screen readers; WCAG 2.2 AA checked with axe |

## Accessibility

- The city search is a Material autocomplete: keyboard navigation, `combobox` semantics.
- A live region announces "3 cities found" or "No cities found".
- Weather icons are hidden from screen readers and replaced by text ("Light rain").
- "High" and "Low" are spoken before temperatures that are shown only as numbers.
- axe-core checks WCAG 2.2 AA in the E2E tests, before and after picking a city.

## Testing

| | Tool | What it covers |
| --- | --- | --- |
| Unit | Vitest (Angular's default runner) | Mappers and weekdays in several time zones, weather codes, the geocoding service (encoding, empty results), the cache interceptor (hits, keys, expiry, errors), components (debounced search, recovery after empty and failed searches, retry) |
| End-to-end | Playwright + axe-core | Search and pick, keyboard only, recovery after an unknown city, forecast error and retry, WCAG 2.2 AA, opening offline |

The E2E tests simulate Open-Meteo, so they don't depend on the real weather or the network.

## Run locally

Requires Node 24.15+ (see `.nvmrc`).

```bash
npm ci
npm start              # http://localhost:4200
npm test               # unit tests (Vitest)
npm run lint           # angular-eslint, including template accessibility rules
npm run test:e2e       # Playwright, against the production build
```

## Deployment

GitHub Actions runs lint, unit tests, the build and the E2E tests on every
pull request. Only `main` is deployed to GitHub Pages. The app is a PWA: the
Angular service worker caches it, so it opens without a connection after the
first visit.
