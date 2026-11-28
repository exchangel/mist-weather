import { getJson, query } from '../http';
import { SEVERITIES, type OfficialAlert, type Severity } from './types';

interface RawAlert {
	alert_id: string;
	severity: string;
	onset: string;
	expires: string | null;
	event_en: string;
	event_de: string;
	headline_en: string;
	headline_de: string;
	description_en: string;
	description_de: string;
	instruction_en: string | null;
	instruction_de: string | null;
}

/** DWD warnings via Bright Sky. DWD publishes German and English only. */
export async function fetchBrightSkyAlerts(
	lat: number,
	lon: number,
	language: string
): Promise<OfficialAlert[]> {
	const raw = await getJson<{ alerts: RawAlert[] }>(
		'https://api.brightsky.dev/alerts?' + query({ lat: lat.toFixed(3), lon: lon.toFixed(3) })
	);
	const de = language === 'de';
	return raw.alerts.map((a) => ({
		id: a.alert_id,
		severity: (SEVERITIES as readonly string[]).includes(a.severity)
			? (a.severity as Severity)
			: 'minor',
		event: de ? a.event_de : a.event_en,
		headline: de ? a.headline_de : a.headline_en,
		description: de ? a.description_de : a.description_en,
		instruction: (de ? a.instruction_de : a.instruction_en) ?? undefined,
		onset: Date.parse(a.onset) / 1000,
		expires: a.expires ? Date.parse(a.expires) / 1000 : Infinity,
		source: 'Deutscher Wetterdienst'
	}));
}
