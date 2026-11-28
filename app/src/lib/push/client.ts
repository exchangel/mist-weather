import { PUBLIC_PUSH_URL, PUBLIC_VAPID_KEY } from '$app/env/public';
import type { Activity } from '../activities';
import type { Severity } from '../api/alerts';
import type { SavedPlace } from '../state/places.svelte';

export type PushSupport = 'ready' | 'needsInstall' | 'unsupported' | 'unconfigured';

// About 5 km: enough for a forecast, too coarse to locate a home.
const COORD_STEP = 0.05;

function isIos(): boolean {
	return (
		/iP(hone|ad|od)/.test(navigator.userAgent) ||
		(navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent))
	);
}

function isStandalone(): boolean {
	return (
		window.matchMedia('(display-mode: standalone)').matches ||
		(navigator as Navigator & { standalone?: boolean }).standalone === true
	);
}

export function pushSupport(): PushSupport {
	if (!PUBLIC_PUSH_URL || !PUBLIC_VAPID_KEY) return 'unconfigured';
	// iOS and iPadOS only offer push to web apps added to the home screen.
	if (isIos() && !isStandalone()) return 'needsInstall';
	if (!('serviceWorker' in navigator) || !('PushManager' in window)) return 'unsupported';
	return 'ready';
}

function base64UrlToBytes(value: string): Uint8Array<ArrayBuffer> {
	const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
	const raw = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4));
	return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

export interface PushPreferences {
	place: SavedPlace;
	timezone: string;
	language: string;
	activities: Activity[];
	alertMinSeverity: Severity;
}

function body(subscription: PushSubscription, prefs: PushPreferences) {
	const round = (v: number) => Math.round(v / COORD_STEP) * COORD_STEP;
	return JSON.stringify({
		subscription: subscription.toJSON(),
		latitude: Number(round(prefs.place.latitude).toFixed(2)),
		longitude: Number(round(prefs.place.longitude).toFixed(2)),
		countryCode: prefs.place.countryCode ?? null,
		timezone: prefs.timezone,
		language: prefs.language,
		activities: prefs.activities.map(
			({ id, label, days, start, end, notify, minutesBefore, eveningTime }) => ({
				id,
				label,
				days,
				start,
				end,
				notify,
				minutesBefore,
				eveningTime
			})
		),
		alertMinSeverity: prefs.alertMinSeverity
	});
}

async function send(method: 'PUT' | 'DELETE', payload: string): Promise<void> {
	const res = await fetch(`${PUBLIC_PUSH_URL}/subscription`, {
		method,
		headers: { 'content-type': 'application/json' },
		body: payload
	});
	if (!res.ok) throw new Error(`Push server answered ${res.status}`);
}

async function currentSubscription(): Promise<PushSubscription | null> {
	const registration = await navigator.serviceWorker.ready;
	return registration.pushManager.getSubscription();
}

/** Must run inside a user gesture: browsers only show the permission prompt then. */
export async function enablePush(prefs: PushPreferences): Promise<boolean> {
	const permission = await Notification.requestPermission();
	if (permission !== 'granted') return false;
	const registration = await navigator.serviceWorker.ready;
	const subscription =
		(await registration.pushManager.getSubscription()) ??
		(await registration.pushManager.subscribe({
			userVisibleOnly: true,
			applicationServerKey: base64UrlToBytes(PUBLIC_VAPID_KEY)
		}));
	await send('PUT', body(subscription, prefs));
	return true;
}

export async function syncPush(prefs: PushPreferences): Promise<void> {
	const subscription = await currentSubscription();
	if (subscription) await send('PUT', body(subscription, prefs));
}

export async function disablePush(): Promise<void> {
	const subscription = await currentSubscription();
	if (!subscription) return;
	await send('DELETE', JSON.stringify({ endpoint: subscription.endpoint }));
	await subscription.unsubscribe();
}
