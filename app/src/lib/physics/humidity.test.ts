import { describe, expect, it } from 'vitest';
import {
	absoluteHumidity,
	airingLowersHumidity,
	dewPoint,
	indoorRelativeHumidity,
	indoorRelativeHumidityWithMoisture,
	saturationVapourPressure
} from './humidity';

describe('humidity', () => {
	it('matches reference saturation pressures', () => {
		expect(saturationVapourPressure(0)).toBeCloseTo(6.112, 3);
		expect(saturationVapourPressure(20)).toBeCloseTo(23.37, 1);
	});

	it('computes dew point', () => {
		expect(dewPoint(0, 90)).toBeCloseTo(-1.4, 1);
		expect(dewPoint(25, 50)).toBeCloseTo(13.9, 1);
		expect(dewPoint(15, 100)).toBeCloseTo(15, 5);
	});

	it('computes absolute humidity', () => {
		// Tables list 17.3 g/m³ for saturated air at 20 °C; Magnus is within 0.5 %.
		expect(absoluteHumidity(20, 20)).toBeCloseTo(17.24, 1);
	});

	it('shows why heated winter air feels dry', () => {
		const td = dewPoint(0, 90);
		expect(indoorRelativeHumidity(td, 21)).toBeCloseTo(22, 0);
	});

	it('caps indoor humidity at saturation', () => {
		expect(indoorRelativeHumidity(25, 21)).toBe(100);
	});

	it('adds moisture released indoors', () => {
		const td = dewPoint(0, 90);
		expect(indoorRelativeHumidityWithMoisture(td, 21, 0)).toBeCloseTo(
			indoorRelativeHumidity(td, 21),
			6
		);
		// Drying laundry (~8 g/m³) turns the same dry winter air into a damp room.
		expect(indoorRelativeHumidityWithMoisture(td, 21, 8)).toBeCloseTo(65.8, 0);
		expect(indoorRelativeHumidityWithMoisture(15, 18, 10)).toBe(100);
	});

	it('only recommends airing when outside air is drier', () => {
		expect(airingLowersHumidity(2, 10)).toBe(true);
		expect(airingLowersHumidity(14, 10)).toBe(false);
	});
});
