# mist

A weather app that tells you how the day will feel, mostly by comparing it with yesterday at the same hour. It runs as an installable web app on phones, tablets and desktops, and costs nothing to host.

- **Today**: felt and actual temperature against yesterday, rain, snow and wind for the next 24 hours, daylight and sunshine.
- **Humidity**: dew point, comfort bands, a temperature/dew point map, what this air does indoors and whether airing out helps.
- **Details**: official warnings (Germany), UV, air quality and pollen when they matter, a timeline with a movable time window compared against yesterday and the local climate, wind and ice, laundry drying.
- English, German and Turkish. Places are kept on the device; there are no accounts or analytics.

## Layout

```
app/     SvelteKit static app (PWA)
worker/  Cloudflare Worker that sends push notifications
```

The worker reuses the app's pure modules (`app/src/lib`) for activity times, forecasts and summaries.

## Develop

```sh
cd app
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests
npm run check      # svelte-check and service worker types
npm run lint
```

```sh
cd worker
npm install
npx wrangler d1 execute mist --local --file schema.sql
npm run vapid-keys # put both values in worker/.dev.vars as VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY,
                   # plus APP_ORIGIN=http://localhost:4319 and VAPID_SUBJECT=http://localhost:4319
npm run dev        # http://localhost:8787, cron via /__scheduled
npm test
```

Build the app against a local worker with `PUBLIC_PUSH_URL=http://localhost:8787 PUBLIC_VAPID_KEY=<public key> npm run build`.

## Deploy (Cloudflare, free plan)

1. `cd worker && npx wrangler login`
2. `npx wrangler d1 create mist --jurisdiction eu` and add the printed `database_id` to `wrangler.toml`.
3. `npx wrangler d1 execute mist --remote --file schema.sql`
4. `npm run vapid-keys`, then `npx wrangler secret put VAPID_PUBLIC_KEY` and `npx wrangler secret put VAPID_PRIVATE_KEY`.
5. `npm run deploy`. `APP_ORIGIN` and `VAPID_SUBJECT` in `wrangler.toml` must match the app's URL.
6. In Cloudflare, create a Worker from the GitHub repository: path `app`, build command `npm run build`, deploy command `npx wrangler deploy` (uses `app/wrangler.jsonc`), build variables `PUBLIC_PUSH_URL` (push worker URL), `PUBLIC_VAPID_KEY` and `NODE_VERSION=24`. The app is then served at `https://mist-weather.<subdomain>.workers.dev`.

## Weather API

The push worker also answers read-only weather requests, so my other apps can share one source:

- `GET /api/v1/forecast?pts=lat,lon;lat,lon&days=1..16&past=0..7&hourly=...&daily=...&timezone=Europe/Berlin&wind=ms|kmh` returns `{ source, fetchedAt, points: [{ requested, latitude, longitude, elevation, timezone, hourly, daily }] }` in Open-Meteo's shape. Up to 60 points; positions are snapped to 0.01°. The allowed variables are listed in `worker/src/api.ts` (cloud layers, 925/850 hPa temperature, visibility, dew point, snow depth and more).
- `GET /api/v1/alerts?lat=&lon=&lang=en|de` returns DWD warnings as `{ source, fetchedAt, alerts }`.

Answers carry `Cache-Control` (30 minutes for forecasts, 10 for warnings) and Workers Caching (`[cache]` in `wrangler.toml`) keeps them, so the same request from several apps costs one upstream call. Browsers may read from `APP_ORIGIN` and the origins in `API_ORIGINS`; requests without an `Origin` header (servers, scheduled jobs) are always allowed. Nothing about the caller is stored.

## Data

Forecasts, geocoding, ERA5 climate data, air quality and pollen come from [Open-Meteo](https://open-meteo.com/) (CC BY 4.0, non-commercial use). Official warnings for Germany: Quelle: Deutscher Wetterdienst, via [Bright Sky](https://brightsky.dev/). Turkish locations link to MGM's warning page, which has no open feed.
