import { expect, it } from 'vitest';
import { aqiCategory, pollenLevel, uvCategory, uvProtectionWindow } from './health';

it('uses WHO UV categories', () => {
	expect(uvCategory(2.9)).toBe('low');
	expect(uvCategory(3)).toBe('moderate');
	expect(uvCategory(7.5)).toBe('high');
	expect(uvCategory(8)).toBe('veryHigh');
	expect(uvCategory(11)).toBe('extreme');
});

it('finds the hours needing sun protection', () => {
	const t = [0, 3600, 7200, 10800];
	expect(uvProtectionWindow(t, [1, 3.2, 4, 2])).toEqual({ from: 3600, to: 10800 });
	expect(uvProtectionWindow(t, [0, 1, 2, 1])).toBeNull();
});

it('uses European AQI bands', () => {
	expect(aqiCategory(15)).toBe('good');
	expect(aqiCategory(40)).toBe('fair');
	expect(aqiCategory(41)).toBe('moderate');
	expect(aqiCategory(120)).toBe('extremelyPoor');
});

it('grades pollen per type', () => {
	expect(pollenLevel('birch', 0)).toBe('none');
	expect(pollenLevel('birch', 5)).toBe('low');
	expect(pollenLevel('grass', 30)).toBe('moderate');
	expect(pollenLevel('ragweed', 25)).toBe('high');
	expect(pollenLevel('ragweed', NaN)).toBe('none');
});
