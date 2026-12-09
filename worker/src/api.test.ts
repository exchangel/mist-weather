import { afterEach, expect, it, vi } from 'vitest';
import { handleApi, openMeteoUrl, parseForecastQuery } from './api';
import type { Env } from './env';

const env = {
	APP_ORIGIN: 'https://mist.example',
	API_ORIGINS: 'https://other.example, http://localhost:5173'
} as Env;

const q = (s: string) => new URLSearchParams(s);

afterEach(() => vi.unstubAllGlobals());

it('reads points, snaps them to about a kilometre and builds one Open-Meteo call', () => {
	const parsed = parseForecastQuery(
		q(
			'pts=50.9617,14.0720;51.05,13.74&days=3&past=2&hourly=temperature_925hPa,cloud_cover_low&wind=ms&timezone=Europe/Berlin'
		)
	);
	expect(parsed.points).toEqual([
		[50.96, 14.07],
		[51.05, 13.74]
	]);
	const url = new URL(openMeteoUrl(parsed));
	expect(url.searchParams.get('latitude')).toBe('50.96,51.05');
	expect(url.searchParams.get('hourly')).toBe('temperature_925hPa,cloud_cover_low');
	expect(url.searchParams.get('forecast_days')).toBe('3');
	expect(url.searchParams.get('past_days')).toBe('2');
	expect(url.searchParams.get('wind_speed_unit')).toBe('ms');
});

it('rejects what it does not serve', () => {
	expect(() => parseForecastQuery(q('pts=50,14&days=17&hourly=temperature_2m'))).toThrow('days');
	expect(() => parseForecastQuery(q('pts=50,14&hourly=secret'))).toThrow('hourly');
	expect(() => parseForecastQuery(q('pts=50,14&past=8&hourly=temperature_2m'))).toThrow('past');
	expect(() => parseForecastQuery(q('pts=95,14&hourly=temperature_2m'))).toThrow('latitude');
	expect(() => parseForecastQuery(q('pts=50,14'))).toThrow('hourly or daily');
	const many = Array.from({ length: 61 }, () => '50,14').join(';');
	expect(() => parseForecastQuery(q(`pts=${many}&hourly=temperature_2m`))).toThrow('pts');
});

it('answers allowed origins with CORS and a cache lifetime, refuses others', async () => {
	vi.stubGlobal(
		'fetch',
		vi.fn(async () =>
			Response.json([
				{
					latitude: 50.96,
					longitude: 14.07,
					elevation: 300,
					timezone: 'Europe/Berlin',
					hourly: { time: [] }
				},
				{
					latitude: 51.05,
					longitude: 13.74,
					elevation: 110,
					timezone: 'Europe/Berlin',
					hourly: { time: [] }
				}
			])
		)
	);
	const url = 'https://w.example/api/v1/forecast?pts=50.96,14.07;51.05,13.74&hourly=temperature_2m';
	const ok = await handleApi(
		new Request(url, { headers: { Origin: 'https://other.example' } }),
		env
	);
	expect(ok.status).toBe(200);
	expect(ok.headers.get('Access-Control-Allow-Origin')).toBe('https://other.example');
	expect(ok.headers.get('Cache-Control')).toBe('public, max-age=1800');
	expect(ok.headers.get('Vary')).toBe('Origin');
	const body = (await ok.json()) as { points: { elevation: number }[] };
	expect(body.points.map((p) => p.elevation)).toEqual([300, 110]);

	const server = await handleApi(new Request(url), env);
	expect(server.status).toBe(200);
	expect(server.headers.get('Access-Control-Allow-Origin')).toBeNull();

	const stranger = await handleApi(
		new Request(url, { headers: { Origin: 'https://evil.example' } }),
		env
	);
	expect(stranger.status).toBe(403);

	const post = await handleApi(new Request(url, { method: 'POST' }), env);
	expect(post.status).toBe(405);
});

it('does not cache upstream failures', async () => {
	vi.stubGlobal(
		'fetch',
		vi.fn(async () => new Response('busy', { status: 503 }))
	);
	const res = await handleApi(
		new Request('https://w.example/api/v1/forecast?pts=50,14&daily=sunrise'),
		env
	);
	expect(res.status).toBe(502);
	expect(res.headers.get('Cache-Control')).toBe('no-store');
});
