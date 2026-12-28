# mist

![mist on a phone](docs/cover.png)

A weather app that tells you how the day will feel, compared with yesterday.
You can install it on a phone, a tablet or a computer.

**Open it:** https://mist-weather.leventb151.workers.dev

## What it shows

- **Today:** how warm it feels and why, rain, snow and wind for the next 24
  hours, daylight and sunshine
- **Humidity:** dew point, how the air feels, what it does inside your home and
  if laundry will dry outside
- **Details:** official warnings (Germany), UV, air quality and pollen on the
  days they matter, and a timeline for the whole week
- Notifications before the times you are usually outside
- English, German and Turkish

Places and settings stay on your device. There are no accounts.

## Run it

You need Node 24.

```sh
cd app
npm install
npm run dev     # http://localhost:5173
npm test
npm run check
npm run lint
```

## Where things are

- `app` the app (SvelteKit). `src/theme.css` is the look shared with my other
  projects.
- `worker` a small server for notifications, it also has a
  [weather api](docs/weather-api.md) for my other apps

How to put it online: [docs/deploy.md](docs/deploy.md).

## Data

Forecasts, places, climate, air quality and pollen come from
[Open-Meteo](https://open-meteo.com/) (CC BY 4.0, non-commercial use). Warnings
for Germany come from Deutscher Wetterdienst through
[Bright Sky](https://brightsky.dev/).

## License

[MIT](LICENSE)
