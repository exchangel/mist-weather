# weather api

The notification server also answers weather requests, so my other apps can use
the same source.

`GET /api/v1/forecast`

| parameter | value |
| --- | --- |
| `pts` | `lat,lon;lat,lon`, up to 60 points, rounded to 0.01° |
| `days` | 1 to 16 |
| `past` | 0 to 7 |
| `hourly`, `daily` | names from Open-Meteo, the allowed ones are in `worker/src/api.ts` |
| `timezone` | for example `Europe/Berlin` |
| `wind` | `ms` or `kmh` |

It returns `{ source, fetchedAt, points }`. Each point has `requested`,
`latitude`, `longitude`, `elevation`, `timezone`, `hourly` and `daily`.

`GET /api/v1/alerts?lat=&lon=&lang=en|de` returns the warnings of the German
weather service as `{ source, fetchedAt, alerts }`.

Forecasts are cached for 30 minutes and warnings for 10. Browsers can read from
`APP_ORIGIN` and from the addresses in `API_ORIGINS`. Requests without an
`Origin` header always work. Nothing about the caller is stored.
