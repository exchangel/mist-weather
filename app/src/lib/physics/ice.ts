import { ICE } from '../insights/thresholds';

export type IceRisk = 'freezingRain' | 'blackIce' | 'frost';

export interface IceConditions {
	surfaceTemperature: number;
	dewPoint: number;
	rain: number;
	precipitation: number;
	recentPrecipitation: number;
	cloudCover: number;
	windSpeed: number;
}

/** Risks, not verdicts: model values are area averages and bridges or shade run colder. */
export function iceRisks(c: IceConditions): IceRisk[] {
	if (!(c.surfaceTemperature <= 0)) return [];
	const risks: IceRisk[] = [];
	if (c.rain > 0) risks.push('freezingRain');
	if (c.precipitation > 0 || c.recentPrecipitation > 0) risks.push('blackIce');
	if (
		c.surfaceTemperature <= c.dewPoint &&
		c.cloudCover <= ICE.frostMaxCloudCover &&
		c.windSpeed <= ICE.frostMaxWindKmh
	) {
		risks.push('frost');
	}
	return risks;
}
