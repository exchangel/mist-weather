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
5. `npm run deploy`. `APP_ORIGIN` and `VAPID_SUBJECT` in `wrangler.toml` must match the Pages URL; change them if `mist-weather.pages.dev` is not the one you get.
6. In Cloudflare Pages, connect the GitHub repository: root directory `app`, build command `npm run build`, output `build`, environment variables `PUBLIC_PUSH_URL` (worker URL) and `PUBLIC_VAPID_KEY`.

## Background photos

Drop photos into `app/static/scenes/` and rebuild; no code changes are needed. Name them
`<season>-<day|night>-<clear|cloudy|rain|snow>.jpg`, where season is `spring`, `summer`, `autumn`,
`winter` or `any` (for example `winter-day-snow.jpg`, `any-night-rain.jpg`). A missing combination
falls back to a season-neutral photo, then to a clear sky, then to the plain gradient. An optional
`<name>-wide.jpg` is used on landscape screens. Portrait 1080×1920, JPEG or WebP, under ~300 KB.

## Data

Forecasts, geocoding, ERA5 climate data, air quality and pollen come from [Open-Meteo](https://open-meteo.com/) (CC BY 4.0, non-commercial use). Official warnings for Germany: Quelle: Deutscher Wetterdienst, via [Bright Sky](https://brightsky.dev/). Turkish locations link to MGM's warning page, which has no open feed.
