import { expect, it } from 'vitest';
import { dewPointBand } from './comfort';

it('maps dew point to comfort bands', () => {
	expect(dewPointBand(-5)).toBe('veryDry');
	expect(dewPointBand(0)).toBe('dry');
	expect(dewPointBand(12)).toBe('comfortable');
	expect(dewPointBand(16)).toBe('humid');
	expect(dewPointBand(19.9)).toBe('muggy');
	expect(dewPointBand(24)).toBe('oppressive');
});
