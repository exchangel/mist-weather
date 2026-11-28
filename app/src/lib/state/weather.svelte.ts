import { get, set } from 'idb-keyval';
import { fetchAirQuality, type AirQuality } from '../api/airQuality';
import { fetchAlerts, type OfficialAlert } from '../api/alerts';
import { fetchForecast, type Forecast } from '../api/forecast';
import { computeNormals, loadNormals, type NormalTables } from '../climate/normals';
import type { SavedPlace } from './places.svelte';

const FRESH_FOR_MS = 15 * 60 * 1000;

interface Snapshot {
	forecast: Forecast;
	airQuality: AirQuality | null;
	alerts: OfficialAlert[];
	language: string;
	/** Coordinates the data belongs to; the GPS entry keeps its id while moving. */
	coords: string;
	fetchedAt: number;
}

const coordsOf = (p: SavedPlace) => `${p.latitude.toFixed(2)},${p.longitude.toFixed(2)}`;

type Status = 'idle' | 'loading' | 'ready' | 'offline';

// Raw state: these are large arrays that are replaced wholesale, never mutated in place.
let snapshot = $state.raw<Snapshot | null>(null);
let normals = $state.raw<NormalTables | undefined>(undefined);
let normalsProgress = $state<number | null>(null);
let status = $state<Status>('idle');
let placeKey = '';
// Plain array on purpose: this bookkeeping is not reactive state.
const normalsRequested: string[] = [];

export const weather = {
	get forecast() {
		return snapshot?.forecast ?? null;
	},
	get airQuality() {
		return snapshot?.airQuality ?? null;
	},
	get alerts() {
		return snapshot?.alerts ?? [];
	},
	get fetchedAt() {
		return snapshot?.fetchedAt ?? 0;
	},
	get normals() {
		return normals;
	},
	/** 0–1 while the climate reference is downloading, otherwise null. */
	get normalsProgress() {
		return normalsProgress;
	},
	get status() {
		return status;
	}
};

async function fetchSnapshot(place: SavedPlace, language: string): Promise<Snapshot> {
	const { latitude: lat, longitude: lon } = place;
	// Air quality and alerts are optional; a failure there must not hide the forecast.
	const [forecast, airQuality, alerts] = await Promise.all([
		fetchForecast(lat, lon),
		fetchAirQuality(lat, lon).catch(() => null),
		fetchAlerts(lat, lon, place.countryCode, language).catch(() => [])
	]);
	return { forecast, airQuality, alerts, language, coords: coordsOf(place), fetchedAt: Date.now() };
}

/** Shows cached data immediately, then refreshes it when stale. */
export async function loadWeather(
	place: SavedPlace,
	language: string,
	force = false
): Promise<void> {
	const key = `weather:${place.id}`;
	if (key !== placeKey) {
		placeKey = key;
		snapshot = (await get<Snapshot>(key).catch(() => undefined)) ?? null;
		normals = undefined;
		void prepareNormals(place);
	}
	const fresh =
		snapshot &&
		snapshot.language === language &&
		snapshot.coords === coordsOf(place) &&
		Date.now() - snapshot.fetchedAt < FRESH_FOR_MS;
	if (fresh && !force) {
		status = 'ready';
		return;
	}
	status = 'loading';
	try {
		const next = await fetchSnapshot(place, language);
		if (placeKey !== key) return;
		snapshot = next;
		status = 'ready';
		void set(key, next).catch(() => undefined);
	} catch {
		if (placeKey === key) status = 'offline';
	}
}

async function prepareNormals(place: SavedPlace): Promise<void> {
	const key = placeKey;
	const { latitude: lat, longitude: lon } = place;
	const stored = await loadNormals(lat, lon).catch(() => undefined);
	if (stored) {
		if (placeKey === key) normals = stored;
		return;
	}
	const id = coordsOf(place);
	if (normalsRequested.includes(id) || !navigator.onLine) return;
	normalsRequested.push(id);
	normalsProgress = 0;
	try {
		const tables = await computeNormals(
			lat,
			lon,
			(done, total) => (normalsProgress = done / total)
		);
		if (placeKey === key) normals = tables;
	} catch {
		// Next launch retries; the app works without the climate comparison.
		normalsRequested.splice(normalsRequested.indexOf(id), 1);
	} finally {
		normalsProgress = null;
	}
}
