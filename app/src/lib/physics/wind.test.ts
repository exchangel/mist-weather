import { expect, it } from 'vitest';
import { compassPoint, windChill } from './wind';

it('computes wind chill from the JAG/TI formula', () => {
	expect(windChill(-10, 30)).toBeCloseTo(-19.5, 1);
	expect(windChill(0, 20)).toBeCloseTo(-5.2, 1);
});

it('is undefined in warm or calm air', () => {
	expect(windChill(15, 30)).toBeNull();
	expect(windChill(0, 3)).toBeNull();
});

it('names compass points', () => {
	expect(compassPoint(0)).toBe('N');
	expect(compassPoint(350)).toBe('N');
	expect(compassPoint(225)).toBe('SW');
	expect(compassPoint(-90)).toBe('W');
});
