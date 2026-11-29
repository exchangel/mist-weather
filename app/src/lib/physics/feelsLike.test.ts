import { expect, it } from 'vitest';
import { explainFeels, feelsParts } from './feelsLike';

it('reproduces the Steadman formula used by Open-Meteo', () => {
	// Dresden, 29 Nov 2026 12:00: 0.7 °C, 67 %, 3.0 m/s; Open-Meteo reported −3.6 °C.
	const p = feelsParts(0.7, 67, 3.0 * 3.6);
	expect(0.7 + p.wind + p.humidity).toBeCloseTo(-3.6, 0);
	expect(p.wind).toBeCloseTo(-2.1, 1);
	expect(p.humidity).toBeLessThan(0);
});

it('splits the shown difference into whole degrees that add up', () => {
	const parts = explainFeels(0.7, -3.6, 67, 10.8);
	const sum = parts.reduce((s, p) => s + p.degrees, 0);
	expect(sum).toBe(Math.round(-3.6) - Math.round(0.7));
	expect(parts.map((p) => p.kind)).toEqual(['wind', 'humidity']);
});

it('lets humid summer air warm while wind cools', () => {
	// 30 °C, 70 % → vapour pressure ≈ 29.7 hPa, so humidity adds about +5.8 °C.
	const parts = explainFeels(30, 33.5, 70, 7.2);
	expect(parts.find((p) => p.kind === 'humidity')!.degrees).toBeGreaterThan(0);
	expect(parts.find((p) => p.kind === 'wind')!.degrees).toBeLessThan(0);
	expect(parts.reduce((s, p) => s + p.degrees, 0)).toBe(4);
});

it('says nothing when air and felt temperature match', () => {
	expect(explainFeels(12, 12, 75, 0)).toEqual([]);
});
