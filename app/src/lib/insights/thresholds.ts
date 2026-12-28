import type { PollenType } from '../api/airQuality';

// WHO UV index categories; protection is advised from 3.
export const UV_STEPS = [3, 6, 8, 11] as const;
export const UV_PROTECTION_FROM = 3;

// european AQI bands (EEA). the card appears above "fair".
export const AQI_STEPS = [20, 40, 60, 80, 100] as const;
export const AQI_SHOW_ABOVE = 40;

// grains/m³ where "moderate" and "high" start. approximations of the european aeroallergen
// network categories; the card appears once any type reaches "high".
export const POLLEN_LEVELS: Record<PollenType, { moderate: number; high: number }> = {
	alder: { moderate: 10, high: 100 },
	birch: { moderate: 10, high: 100 },
	olive: { moderate: 10, high: 100 },
	grass: { moderate: 10, high: 50 },
	mugwort: { moderate: 5, high: 20 },
	ragweed: { moderate: 5, high: 20 }
};

export const ICE = {
	// wet surfaces stay slippery for a while after precipitation stops.
	recentPrecipitationHours: 3,
	frostMaxCloudCover: 30,
	frostMaxWindKmh: 10
} as const;

export const WIND = {
	showGustsFromKmh: 40,
	strongGustsKmh: 60
} as const;

// hand-tuned for the first release; documented on the about page.
export const DRYING = {
	// typical values for a good drying day in central europe.
	referenceEt0MmPerHour: 0.25,
	referenceVpdKpa: 1.0,
	tierScores: [0.5, 1.0, 1.8],
	rainProbabilityPenalty: 30,
	rainProbabilityPoor: 50,
	rainPoorMm: 0.2,
	dayStartHour: 9,
	dayEndHour: 18
} as const;

// differences below these are not worth mentioning on the home screen.
export const NOTABLE_CHANGE = {
	apparent: 3,
	gusts: 15,
	precipitation: 1,
	dewPoint: 3,
	cloudCover: 30
} as const;
export const COMPARE_HOURS = 6;

export const SUN_STEPS_MINUTES = [10, 30, 50] as const;
