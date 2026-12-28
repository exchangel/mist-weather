# putting it online

Both parts run on the free plan of Cloudflare.

## The notification server

```sh
cd worker
npx wrangler login
npx wrangler d1 create mist --jurisdiction eu   # put the printed database_id into wrangler.toml
npx wrangler d1 execute mist --remote --file schema.sql
npm run vapid-keys
npx wrangler secret put VAPID_PUBLIC_KEY
npx wrangler secret put VAPID_PRIVATE_KEY
npm run deploy
```

`APP_ORIGIN` and `VAPID_SUBJECT` in `wrangler.toml` have to be the address of
the app.

## The app

In Cloudflare, create a Worker from the GitHub repository:

- path: `app`
- build command: `npm run build`
- deploy command: `npx wrangler deploy`
- build variables: `PUBLIC_PUSH_URL` (address of the notification server),
  `PUBLIC_VAPID_KEY` and `NODE_VERSION=24`

Every push to `main` is then built and published.

## Trying notifications on your computer

```sh
cd worker
npx wrangler d1 execute mist --local --file schema.sql
npm run vapid-keys
npm run dev   # http://localhost:8787, run the timer with /__scheduled
```

Put the two keys into `worker/.dev.vars` as `VAPID_PUBLIC_KEY` and
`VAPID_PRIVATE_KEY`, together with `APP_ORIGIN=http://localhost:4319` and
`VAPID_SUBJECT=http://localhost:4319`. Then build the app against it:

```sh
cd app
PUBLIC_PUSH_URL=http://localhost:8787 PUBLIC_VAPID_KEY=<public key> npm run build
```
