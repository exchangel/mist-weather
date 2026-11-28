import { expect, it } from 'vitest';
import { forecastFixture, T0 } from './insights/fixtures';
import { sceneAt, sceneStyle, seasonOf } from './scenes';

it('maps months to seasons on both hemispheres', () => {
	expect(seasonOf(1, 52)).toBe('winter');
	expect(seasonOf(4, 41)).toBe('spring');
	expect(seasonOf(7, 52)).toBe('summer');
	expect(seasonOf(7, -33)).toBe('winter');
});

it('reads the sky of the current hour', () => {
	const snowyNight = forecastFixture({ snowfall: () => 0.2, isDay: () => 0 });
	expect(sceneAt(snowyNight, T0 + 3600, 52)).toEqual({
		season: 'winter',
		daypart: 'night',
		sky: 'snow'
	});
	const grey = forecastFixture({ cloudCover: () => 90 });
	expect(sceneAt(grey, T0 + 3600, 52).sky).toBe('cloudy');
});

it('styles every combination of season, time and sky', () => {
	for (const season of ['winter', 'spring', 'summer', 'autumn'] as const) {
		for (const daypart of ['day', 'night'] as const) {
			for (const sky of ['clear', 'cloudy', 'rain', 'snow'] as const) {
				const style = sceneStyle({ season, daypart, sky });
				expect(style.background).toMatch(/linear-gradient\(180deg, #/);
				expect(style.background).not.toContain('undefined');
			}
		}
	}
});

it('lets daylight in only on clear days', () => {
	expect(sceneStyle({ season: 'summer', daypart: 'day', sky: 'clear' }).background).toContain(
		'255 236 150'
	);
	expect(sceneStyle({ season: 'summer', daypart: 'day', sky: 'rain' }).background).not.toContain(
		'radial'
	);
	expect(sceneStyle({ season: 'summer', daypart: 'night', sky: 'clear' }).background).not.toContain(
		'radial'
	);
});

it('derives a solid bar colour from the top of the sky', () => {
	const bar = sceneStyle({ season: 'summer', daypart: 'day', sky: 'clear' }).bar;
	expect(bar).toMatch(/^#[0-9a-f]{6}$/);
	// #5fb6ea pulled 30 % towards #0b2a4a.
	expect(bar).toBe('#468cba');
});
