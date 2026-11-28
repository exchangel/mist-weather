import { i18n } from '../i18n/index.svelte';
import { activePlace } from '../state/places.svelte';
import { settings } from '../state/settings.svelte';
import { weather } from '../state/weather.svelte';
import { syncPush, type PushPreferences } from './client';

const DEBOUNCE_MS = 2000;

export function pushPreferences(): PushPreferences | null {
	const place = activePlace();
	if (!place) return null;
	return {
		place: $state.snapshot(place),
		timezone: weather.forecast?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
		language: i18n.language,
		activities: $state.snapshot(settings.activities),
		alertMinSeverity: settings.alertMinSeverity
	};
}

/** Keeps the server copy of the preferences current while notifications are on. Call inside an effect root. */
export function watchPushPreferences(): void {
	let timer: ReturnType<typeof setTimeout> | undefined;
	$effect(() => {
		if (!settings.notifications) return;
		const prefs = pushPreferences();
		if (!prefs) return;
		clearTimeout(timer);
		timer = setTimeout(() => void syncPush(prefs).catch(() => undefined), DEBOUNCE_MS);
	});
}
