import { version } from '$app/env';
import { assets, immutable, prerendered } from '$app/manifest';
import { self } from '$app/service-worker';
import type { PushPayload } from '../lib/push/payload';

const CACHE = `mist-${version}`;
// Photos are large and only one is shown at a time, so they are cached when first used.
const PHOTOS = '/scenes/';
const PHOTO_CACHE = 'mist-scenes';
const SHELL = [
	...immutable.map((f) => f.path),
	...assets.map((f) => f.path).filter((p) => !`/${p}`.replace(/^\/\//, '/').startsWith(PHOTOS)),
	...prerendered.map((f) => f.path)
];

self.addEventListener('install', (event) => {
	event.waitUntil(
		caches
			.open(CACHE)
			.then((cache) => cache.addAll(SHELL))
			.then(() => self.skipWaiting())
	);
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) =>
				Promise.all(
					keys.filter((k) => k !== CACHE && k !== PHOTO_CACHE).map((k) => caches.delete(k))
				)
			)
			.then(() => self.clients.claim())
	);
});

// App shell and photos only. Weather data lives in IndexedDB, so API calls go straight to the network.
self.addEventListener('fetch', (event) => {
	const url = new URL(event.request.url);
	if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
	if (url.pathname.startsWith(PHOTOS)) {
		event.respondWith(
			caches.open(PHOTO_CACHE).then(async (cache) => {
				const hit = await cache.match(event.request);
				if (hit) return hit;
				const res = await fetch(event.request);
				if (res.ok) await cache.put(event.request, res.clone());
				return res;
			})
		);
		return;
	}
	event.respondWith(
		caches.match(event.request, { ignoreSearch: true }).then(
			(hit) =>
				hit ??
				fetch(event.request).catch(async () => {
					if (event.request.mode === 'navigate') {
						const shell = await caches.match('/');
						if (shell) return shell;
					}
					return Response.error();
				})
		)
	);
});

self.addEventListener('push', (event) => {
	const data = event.data?.json() as PushPayload | undefined;
	if (!data) return;
	event.waitUntil(
		self.registration.showNotification(data.title, {
			body: data.body,
			tag: data.tag,
			icon: '/icon-192.png',
			badge: '/badge-96.png',
			data: { path: data.path }
		})
	);
});

self.addEventListener('notificationclick', (event) => {
	event.notification.close();
	const path = (event.notification.data as { path?: string } | null)?.path ?? '/';
	event.waitUntil(
		self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
			const open = windows.find((w) => new URL(w.url).origin === self.location.origin);
			if (open) return open.focus().then((w) => w.navigate(path));
			return self.clients.openWindow(path);
		})
	);
});
