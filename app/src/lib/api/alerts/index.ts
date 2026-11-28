import { fetchBrightSkyAlerts } from './brightSky';
import type { OfficialAlert } from './types';

export type { OfficialAlert, Severity } from './types';
export { SEVERITIES, severityRank } from './types';

/** MGM has no open warning feed, so Turkish locations link to its warning map instead. */
export const EXTERNAL_ALERT_PAGES: Record<string, { name: string; url: string }> = {
	TR: { name: 'MGM Meteouyarı', url: 'https://www.mgm.gov.tr/meteouyari/' }
};

export function hasAlertFeed(countryCode: string | undefined): boolean {
	return countryCode === 'DE';
}

export async function fetchAlerts(
	lat: number,
	lon: number,
	countryCode: string | undefined,
	language: string
): Promise<OfficialAlert[]> {
	if (!hasAlertFeed(countryCode)) return [];
	const now = Date.now() / 1000;
	const alerts = await fetchBrightSkyAlerts(lat, lon, language);
	return alerts.filter((a) => a.expires > now);
}
