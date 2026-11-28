import { expect, it } from 'vitest';
import { isAnkara } from './easter';

it('recognises Ankara by name, region or position', () => {
	expect(isAnkara({ name: 'Ankara', latitude: 0, longitude: 0 })).toBe(true);
	expect(isAnkara({ name: 'Çankaya', region: 'Ankara', latitude: 0, longitude: 0 })).toBe(true);
	expect(isAnkara({ name: '', latitude: 39.92, longitude: 32.85 })).toBe(true);
	expect(isAnkara({ name: 'Polatlı', latitude: 39.58, longitude: 32.14 })).toBe(true);
});

it('leaves other places alone', () => {
	expect(
		isAnkara({ name: 'Istanbul', region: 'Istanbul', latitude: 41.01, longitude: 28.98 })
	).toBe(false);
	expect(isAnkara({ name: 'Dresden', region: 'Sachsen', latitude: 51.05, longitude: 13.74 })).toBe(
		false
	);
});
