import { expect, it } from 'vitest';
import { forecastFixture, T0 } from './insights/fixtures';
import { skyAt } from './sky';

const at = (fields: Parameters<typeof forecastFixture>[0]) =>
	skyAt(forecastFixture(fields), T0 + 3600);

it('reads the sky of the current hour', () => {
	expect(at({ cloudCover: () => 20, isDay: () => 1 })).toBe('sun');
	expect(at({ cloudCover: () => 90, isDay: () => 1 })).toBe('clouds');
	expect(at({ precipitation: () => 0.4, isDay: () => 1 })).toBe('rain');
	expect(at({ isDay: () => 0 })).toBe('night');
});

it('shows snow and rain at night too', () => {
	expect(at({ snowfall: () => 0.2, precipitation: () => 0.2, isDay: () => 0 })).toBe('snow');
	expect(at({ precipitation: () => 0.4, isDay: () => 0 })).toBe('rain');
});

it('has no sky before the forecast is there or outside of it', () => {
	expect(skyAt(null, T0)).toBeUndefined();
	expect(skyAt(forecastFixture({}), T0 - 86400 * 30)).toBeUndefined();
});
