import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { City, Forecast } from '../weather/weather.models';
import { ForecastCard } from './forecast-card';

const city: City = { id: 1, name: 'Barranquilla', region: 'Atlántico, Colombia', latitude: 10.97, longitude: -74.78 };
const forecast: Forecast = {
  current: { temperature: 33, weatherCode: 1, isDay: true },
  today: { date: '2026-11-30', max: 33, min: 27, weatherCode: 3 },
  nextDays: [
    { date: '2026-12-01', max: 32, min: 27, weatherCode: 53 },
    { date: '2026-12-02', max: 32, min: 26, weatherCode: 61 },
    { date: '2026-12-03', max: 30, min: 25, weatherCode: 95 },
  ],
};

async function render() {
  const fixture = TestBed.createComponent(ForecastCard);
  fixture.componentRef.setInput('city', city);
  fixture.componentRef.setInput('forecast', forecast);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('ForecastCard', () => {
  it('shows the city, the current weather and today', async () => {
    const card = await render();
    expect(card.querySelector('h2')?.textContent).toContain('Barranquilla');
    expect(card.querySelector('h2')?.textContent).toContain('Atlántico, Colombia');
    expect(card.querySelector('.temperature')?.textContent).toBe('33°C');
    expect(card.querySelector('.description')?.textContent).toBe('Mainly clear');
  });

  it('lists the next three days with their weekday and description', async () => {
    const days = [...(await render()).querySelectorAll('.day')];
    expect(days.map((d) => d.querySelector('.weekday')?.textContent)).toEqual(['Tuesday', 'Wednesday', 'Thursday']);
    expect(days[2].textContent).toContain('Thunderstorm');
  });

  it('names the card after the city and hides the icons from screen readers', async () => {
    const card = await render();
    const article = card.querySelector('article')!;
    expect(card.querySelector(`#${article.getAttribute('aria-labelledby')}`)?.textContent).toContain('Barranquilla');
    for (const icon of card.querySelectorAll('.material-symbols-outlined')) {
      expect(icon.getAttribute('aria-hidden')).toBe('true');
    }
  });
});
