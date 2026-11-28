import { get, set } from 'idb-keyval';
import type { Activity } from '../activities';
import type { Severity } from '../api/alerts';
import { deviceLanguage, i18n, type Language } from '../i18n/index.svelte';

export interface Settings {
	/** null follows the device language. */
	language: Language | null;
	showAllCards: boolean;
	indoorTemperature: number;
	activities: Activity[];
	notifications: boolean;
	alertMinSeverity: Severity;
}

const KEY = 'settings';

export const settings = $state<Settings>({
	language: null,
	showAllCards: false,
	indoorTemperature: 21,
	activities: [],
	notifications: false,
	alertMinSeverity: 'moderate'
});

function assign<K extends keyof Settings>(key: K, value: Settings[K]): void {
	settings[key] = value;
}

export async function loadSettings(): Promise<void> {
	const stored = await get<Partial<Settings>>(KEY).catch(() => undefined);
	// Copy only fields that still exist, so settings from older versions do not linger.
	if (stored) {
		for (const key of Object.keys(settings) as (keyof Settings)[]) {
			if (stored[key] !== undefined) assign(key, stored[key]);
		}
	}
	applyLanguage();
}

export function saveSettings(): Promise<void> {
	return set(KEY, $state.snapshot(settings)).catch(() => undefined);
}

export function applyLanguage(): void {
	i18n.language = settings.language ?? deviceLanguage();
}
