import { fetchBrightSkyAlerts } from '../../app/src/lib/api/alerts/brightSky';
import type { Env } from './env';

// read-only weather API for other apps of mine. it forwards to open-meteo and bright sky and lets
// workers caching ([cache] in wrangler.toml) keep each answer for a while, so several apps asking
// for the same places cost one upstream request. nothing about the caller is stored.

const OPEN_METEO = 'https://api.open-meteo.com/v1/forecast';
const MAX_POINTS = 60;
const MAX_DAYS = 16;
const MAX_PAST_DAYS = 7;
// about 1 km. fine enough to tell a valley from a summit, coarse enough to share cache entries.
const STEP = 0.01;
const FORECAST_MAX_AGE = 30 * 60;
const ALERTS_MAX_AGE = 10 * 60;

export const HOURLY = new Set([
	'temperature_2m',
	'apparent_temperature',
	'dew_point_2m',
	'relative_humidity_2m',
	'precipitation',
	'precipitation_probability',
	'rain',
	'snowfall',
	'snow_depth',
	'wind_speed_10m',
	'wind_gusts_10m',
	'wind_direction_10m',
	'cloud_cover',
	'cloud_cover_low',
	'cloud_cover_mid',
	'cloud_cover_high',
	'visibility',
	'temperature_925hPa',
	'temperature_850hPa',
	'soil_temperature_0cm',
	'freezing_level_height',
	'is_day'
]);

export const DAILY = new Set([
	'temperature_2m_max',
	'temperature_2m_min',
	'apparent_temperature_max',
	'apparent_temperature_min',
	'precipitation_sum',
	'precipitation_probability_max',
	'snowfall_sum',
	'wind_speed_10m_max',
	'wind_gusts_10m_max',
	'sunrise',
	'sunset',
	'sunshine_duration',
	'daylight_duration',
	'uv_index_max'
]);

export class ApiError extends Error {}

function need(condition: unknown, message: string): asserts condition {
	if (!condition) throw new ApiError(message);
}

const snap = (v: number) => Number((Math.round(v / STEP) * STEP).toFixed(2));

function coord(raw: string, max: number, what: string): number {
	const v = Number(raw);
	need(raw.trim() !== '' && Number.isFinite(v) && Math.abs(v) <= max, what);
	return snap(v);
}

function list(raw: string | null, allowed: Set<string>, what: string): string[] {
	if (!raw) return [];
	const items = raw.split(',').filter(Boolean);
	need(items.length <= allowed.size, what);
	for (const i of items) need(allowed.has(i), `${what}: ${i}`);
	return [...new Set(items)];
}

function isTimeZone(value: string): boolean {
	if (value === 'auto') return true;
	try {
		new Intl.DateTimeFormat('en', { timeZone: value });
		return true;
	} catch {
		return false;
	}
}

export interface ForecastQuery {
	points: [number, number][];
	days: number;
	past: number;
	hourly: string[];
	daily: string[];
	timezone: string;
	windUnit: 'kmh' | 'ms';
}

/** `pts=lat,lon;lat,lon`, `days`, `past`, `hourly`, `daily`, `timezone`, `wind=ms|kmh`. */
export function parseForecastQuery(params: URLSearchParams): ForecastQuery {
	const pts = (params.get('pts') ?? '').split(';').filter(Boolean);
	need(pts.length > 0 && pts.length <= MAX_POINTS, 'pts');
	const points = pts.map((p) => {
		const [lat, lon, extra] = p.split(',');
		need(lat !== undefined && lon !== undefined && extra === undefined, 'pts');
		return [coord(lat, 90, 'latitude'), coord(lon, 180, 'longitude')] as [number, number];
	});
	const days = Number(params.get('days') ?? '7');
	need(Number.isInteger(days) && days >= 1 && days <= MAX_DAYS, 'days');
	const past = Number(params.get('past') ?? '0');
	need(Number.isInteger(past) && past >= 0 && past <= MAX_PAST_DAYS, 'past');
	const hourly = list(params.get('hourly'), HOURLY, 'hourly');
	const daily = list(params.get('daily'), DAILY, 'daily');
	need(hourly.length + daily.length > 0, 'hourly or daily');
	const timezone = params.get('timezone') ?? 'auto';
	need(isTimeZone(timezone), 'timezone');
	const wind = params.get('wind') ?? 'kmh';
	need(wind === 'kmh' || wind === 'ms', 'wind');
	return { points, days, past, hourly, daily, timezone, windUnit: wind };
}

export function openMeteoUrl(q: ForecastQuery): string {
	const p = new URLSearchParams({
		latitude: q.points.map((x) => x[0].toFixed(2)).join(','),
		longitude: q.points.map((x) => x[1].toFixed(2)).join(','),
		forecast_days: String(q.days),
		past_days: String(q.past),
		timezone: q.timezone,
		wind_speed_unit: q.windUnit
	});
	if (q.hourly.length) p.set('hourly', q.hourly.join(','));
	if (q.daily.length) p.set('daily', q.daily.join(','));
	return `${OPEN_METEO}?${p}`;
}

interface OpenMeteoPoint {
	latitude: number;
	longitude: number;
	elevation: number;
	timezone: string;
	hourly?: Record<string, unknown[]>;
	daily?: Record<string, unknown[]>;
}

async function forecast(params: URLSearchParams): Promise<Response> {
	const q = parseForecastQuery(params);
	const res = await fetch(openMeteoUrl(q), { signal: AbortSignal.timeout(15_000) });
	if (!res.ok) return json({ error: `open-meteo ${res.status}` }, 502, 0);
	const body = (await res.json()) as OpenMeteoPoint | OpenMeteoPoint[];
	// open-meteo answers one point with an object and several with an array.
	const points = (Array.isArray(body) ? body : [body]).map((p, i) => ({
		requested: q.points[i],
		latitude: p.latitude,
		longitude: p.longitude,
		elevation: p.elevation,
		timezone: p.timezone,
		hourly: p.hourly ?? null,
		daily: p.daily ?? null
	}));
	return json(
		{ source: 'Open-Meteo (CC BY 4.0)', fetchedAt: new Date().toISOString(), points },
		200,
		FORECAST_MAX_AGE
	);
}

async function alerts(params: URLSearchParams): Promise<Response> {
	const lat = coord(params.get('lat') ?? '', 90, 'lat');
	const lon = coord(params.get('lon') ?? '', 180, 'lon');
	const lang = params.get('lang') ?? 'en';
	need(lang === 'en' || lang === 'de', 'lang');
	const list = await fetchBrightSkyAlerts(lat, lon, lang);
	return json(
		{
			source: 'Deutscher Wetterdienst via Bright Sky',
			fetchedAt: new Date().toISOString(),
			// infinity (no end given) does not survive JSON.
			alerts: list.map((a) => ({ ...a, expires: Number.isFinite(a.expires) ? a.expires : null }))
		},
		200,
		ALERTS_MAX_AGE
	);
}

function json(data: unknown, status: number, maxAge: number): Response {
	return new Response(JSON.stringify(data), {
		status,
		headers: {
			'Content-Type': 'application/json; charset=utf-8',
			'Cache-Control': maxAge > 0 ? `public, max-age=${maxAge}` : 'no-store'
		}
	});
}

/** origins allowed to read the API from a browser. servers (no origin header) may always read. */
export function apiOrigins(env: Env): string[] {
	return [env.APP_ORIGIN, ...(env.API_ORIGINS ?? '').split(',')]
		.map((s) => s.trim())
		.filter(Boolean);
}

function withCors(res: Response, origin: string | null, env: Env): Response {
	const out = new Response(res.body, res);
	if (origin && apiOrigins(env).includes(origin)) {
		out.headers.set('Access-Control-Allow-Origin', origin);
		out.headers.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
		out.headers.set('Access-Control-Max-Age', '86400');
	}
	// the CORS header depends on the caller, so cached copies must be kept per origin.
	out.headers.set('Vary', 'Origin');
	return out;
}

export function isApiPath(pathname: string): boolean {
	return pathname.startsWith('/api/v1/');
}

export async function handleApi(request: Request, env: Env): Promise<Response> {
	const url = new URL(request.url);
	const origin = request.headers.get('Origin');
	if (origin && !apiOrigins(env).includes(origin))
		return withCors(new Response(null, { status: 403 }), origin, env);
	if (request.method === 'OPTIONS')
		return withCors(new Response(null, { status: 204 }), origin, env);
	if (request.method !== 'GET') return withCors(new Response(null, { status: 405 }), origin, env);
	let res: Response;
	try {
		if (url.pathname === '/api/v1/forecast') res = await forecast(url.searchParams);
		else if (url.pathname === '/api/v1/alerts') res = await alerts(url.searchParams);
		else res = new Response(null, { status: 404 });
	} catch (error) {
		res =
			error instanceof ApiError
				? new Response(error.message, { status: 400, headers: { 'Cache-Control': 'no-store' } })
				: json({ error: 'upstream failed' }, 502, 0);
	}
	return withCors(res, origin, env);
}
