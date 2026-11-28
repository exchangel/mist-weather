import { del, get, set } from 'idb-keyval';
import { guessCountry, type Place } from '../api/geocoding';
import { t } from '../i18n/index.svelte';

export interface SavedPlace extends Place {
	id: string;
	/** The device position; refreshed on launch and shown under a translated name. */
	gps?: boolean;
}

interface PlacesData {
	list: SavedPlace[];
	activeId: string | null;
	/** Set once the automatic location prompt has been shown, so it is never repeated. */
	askedForLocation: boolean;
}

const KEY = 'places';
const GPS_ID = 'gps';

export const places = $state<PlacesData>({ list: [], activeId: null, askedForLocation: false });

export function placeName(p: SavedPlace): string {
	return p.gps ? t('places.current') : p.name;
}

export function activePlace(): SavedPlace | undefined {
	return places.list.find((p) => p.id === places.activeId) ?? places.list[0];
}

export async function loadPlaces(): Promise<void> {
	const stored = await get<PlacesData>(KEY).catch(() => undefined);
	if (stored) Object.assign(places, stored);
}

function save(): Promise<void> {
	return set(KEY, $state.snapshot(places)).catch(() => undefined);
}

export function placeId(p: Place): string {
	return `${p.latitude.toFixed(3)},${p.longitude.toFixed(3)}`;
}

export function addPlace(p: Place): SavedPlace {
	const id = placeId(p);
	let saved = places.list.find((x) => x.id === id);
	if (!saved) {
		saved = { ...p, id };
		places.list.push(saved);
	}
	places.activeId = id;
	void save();
	return saved;
}

export function selectPlace(id: string): void {
	places.activeId = id;
	void save();
}

export function removePlace(id: string): void {
	places.list = places.list.filter((p) => p.id !== id);
	if (places.activeId === id) places.activeId = places.list[0]?.id ?? null;
	void del(`weather:${id}`).catch(() => undefined);
	void save();
}

export function renamePlace(id: string, name: string): void {
	const p = places.list.find((x) => x.id === id);
	if (p && name.trim()) {
		p.name = name.trim();
		void save();
	}
}

function currentPosition(): Promise<GeolocationPosition> {
	return new Promise((resolve, reject) =>
		navigator.geolocation.getCurrentPosition(resolve, reject, {
			enableHighAccuracy: false,
			maximumAge: 10 * 60 * 1000,
			timeout: 15_000
		})
	);
}

/** Adds or refreshes the device-location entry. Resolves false when permission is refused. */
export async function locateDevice(makeActive: boolean): Promise<boolean> {
	places.askedForLocation = true;
	if (!('geolocation' in navigator)) {
		void save();
		return false;
	}
	try {
		const { coords } = await currentPosition();
		const entry: SavedPlace = {
			id: GPS_ID,
			gps: true,
			name: '',
			latitude: coords.latitude,
			longitude: coords.longitude,
			countryCode: guessCountry(coords.latitude, coords.longitude)
		};
		const i = places.list.findIndex((p) => p.id === GPS_ID);
		if (i >= 0) places.list[i] = entry;
		else places.list.unshift(entry);
		if (makeActive || !places.activeId) places.activeId = GPS_ID;
		return true;
	} catch {
		return false;
	} finally {
		void save();
	}
}

export function hasGpsPlace(): boolean {
	return places.list.some((p) => p.gps);
}
