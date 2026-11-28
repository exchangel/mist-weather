import { expect, it } from 'vitest';
import { iceRisks, type IceConditions } from './ice';

const calm: IceConditions = {
	surfaceTemperature: -2,
	dewPoint: -1,
	rain: 0,
	precipitation: 0,
	recentPrecipitation: 0,
	cloudCover: 10,
	windSpeed: 5
};

it('flags hoar frost on clear, calm nights', () => {
	expect(iceRisks(calm)).toEqual(['frost']);
	expect(iceRisks({ ...calm, cloudCover: 90 })).toEqual([]);
	expect(iceRisks({ ...calm, dewPoint: -5 })).toEqual([]);
});

it('flags black ice after precipitation on a frozen surface', () => {
	expect(iceRisks({ ...calm, cloudCover: 90, recentPrecipitation: 0.4 })).toEqual(['blackIce']);
});

it('flags freezing rain', () => {
	expect(iceRisks({ ...calm, cloudCover: 100, rain: 0.5, precipitation: 0.5 })).toEqual([
		'freezingRain',
		'blackIce'
	]);
});

it('ignores warm surfaces and missing data', () => {
	expect(iceRisks({ ...calm, surfaceTemperature: 1, rain: 2 })).toEqual([]);
	expect(iceRisks({ ...calm, surfaceTemperature: NaN })).toEqual([]);
});
