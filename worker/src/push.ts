// Web Push with VAPID (RFC 8292) and aes128gcm payload encryption (RFC 8291), on Web Crypto only.

const encoder = new TextEncoder();

function utf8(text: string): Uint8Array<ArrayBuffer> {
	return Uint8Array.from(encoder.encode(text));
}
const RECORD_SIZE = 4096;
const TOKEN_LIFETIME_S = 12 * 3600;

export function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
	const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
	const raw = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4));
	return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

export function toBase64Url(bytes: Uint8Array): string {
	let raw = '';
	for (const b of bytes) raw += String.fromCharCode(b);
	return btoa(raw).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function concat(...parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
	const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
	let offset = 0;
	for (const p of parts) {
		out.set(p, offset);
		offset += p.length;
	}
	return out;
}

async function hmac(
	key: Uint8Array<ArrayBuffer>,
	data: Uint8Array<ArrayBuffer>
): Promise<Uint8Array<ArrayBuffer>> {
	const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, [
		'sign'
	]);
	return new Uint8Array(await crypto.subtle.sign('HMAC', k, data));
}

/** P-256 private key from the raw scalar plus its uncompressed public point. */
function privateJwk(d: Uint8Array, publicRaw: Uint8Array): JsonWebKey {
	return {
		kty: 'EC',
		crv: 'P-256',
		d: toBase64Url(d),
		x: toBase64Url(publicRaw.slice(1, 33)),
		y: toBase64Url(publicRaw.slice(33, 65))
	};
}

export interface EncryptOptions {
	/** Fixed values for tests; production uses fresh random ones per message. */
	salt?: Uint8Array<ArrayBuffer>;
	serverKeys?: { privateKey: Uint8Array; publicKey: Uint8Array<ArrayBuffer> };
}

export async function encryptPayload(
	plaintext: Uint8Array<ArrayBuffer>,
	uaPublic: Uint8Array<ArrayBuffer>,
	authSecret: Uint8Array<ArrayBuffer>,
	options: EncryptOptions = {}
): Promise<Uint8Array<ArrayBuffer>> {
	const salt = options.salt ?? crypto.getRandomValues(new Uint8Array(16));

	let asPrivate: CryptoKey;
	let asPublic: Uint8Array<ArrayBuffer>;
	if (options.serverKeys) {
		asPublic = options.serverKeys.publicKey;
		asPrivate = await crypto.subtle.importKey(
			'jwk',
			privateJwk(options.serverKeys.privateKey, asPublic),
			{ name: 'ECDH', namedCurve: 'P-256' },
			false,
			['deriveBits']
		);
	} else {
		const pair = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, [
			'deriveBits'
		])) as CryptoKeyPair;
		asPrivate = pair.privateKey;
		asPublic = new Uint8Array(
			(await crypto.subtle.exportKey('raw', pair.publicKey)) as ArrayBuffer
		);
	}

	const uaKey = await crypto.subtle.importKey(
		'raw',
		uaPublic,
		{ name: 'ECDH', namedCurve: 'P-256' },
		false,
		[]
	);
	// Workers' type definitions spell this field `$public`; the runtime expects the standard `public`.
	const ecdh = { name: 'ECDH', public: uaKey } as unknown as SubtleCryptoDeriveKeyAlgorithm;
	const ecdhSecret = new Uint8Array(await crypto.subtle.deriveBits(ecdh, asPrivate, 256));

	// HKDF with a single 32-byte block, written out as in RFC 8291 section 3.4.
	const prkKey = await hmac(authSecret, ecdhSecret);
	const keyInfo = concat(utf8('WebPush: info\0'), uaPublic, asPublic, new Uint8Array([1]));
	const ikm = await hmac(prkKey, keyInfo);
	const prk = await hmac(salt, ikm);
	const cek = (await hmac(prk, utf8('Content-Encoding: aes128gcm\0\x01'))).slice(0, 16);
	const nonce = (await hmac(prk, utf8('Content-Encoding: nonce\0\x01'))).slice(0, 12);

	const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
	// 0x02 marks the last (and only) record, no extra padding.
	const ciphertext = new Uint8Array(
		await crypto.subtle.encrypt(
			{ name: 'AES-GCM', iv: nonce },
			key,
			concat(plaintext, new Uint8Array([2]))
		)
	);

	const header = new Uint8Array(21 + asPublic.length);
	header.set(salt, 0);
	new DataView(header.buffer).setUint32(16, RECORD_SIZE);
	header[20] = asPublic.length;
	header.set(asPublic, 21);
	return concat(header, ciphertext);
}

export interface Vapid {
	publicKey: string;
	privateKey: string;
	subject: string;
}

export async function vapidAuthorization(
	endpoint: string,
	vapid: Vapid,
	now = Date.now()
): Promise<string> {
	const header = toBase64Url(utf8(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
	const claims = toBase64Url(
		utf8(
			JSON.stringify({
				aud: new URL(endpoint).origin,
				exp: Math.floor(now / 1000) + TOKEN_LIFETIME_S,
				sub: vapid.subject
			})
		)
	);
	const key = await crypto.subtle.importKey(
		'jwk',
		privateJwk(fromBase64Url(vapid.privateKey), fromBase64Url(vapid.publicKey)),
		{ name: 'ECDSA', namedCurve: 'P-256' },
		false,
		['sign']
	);
	// Web Crypto already returns the raw r||s signature that JWS expects.
	const signature = await crypto.subtle.sign(
		{ name: 'ECDSA', hash: 'SHA-256' },
		key,
		utf8(`${header}.${claims}`)
	);
	return `vapid t=${header}.${claims}.${toBase64Url(new Uint8Array(signature))}, k=${vapid.publicKey}`;
}

export interface Subscription {
	endpoint: string;
	p256dh: string;
	auth: string;
}

export async function sendPush(
	sub: Subscription,
	payload: object,
	vapid: Vapid,
	ttlSeconds: number
): Promise<Response> {
	const body = await encryptPayload(
		utf8(JSON.stringify(payload)),
		fromBase64Url(sub.p256dh),
		fromBase64Url(sub.auth)
	);
	return fetch(sub.endpoint, {
		method: 'POST',
		headers: {
			Authorization: await vapidAuthorization(sub.endpoint, vapid),
			'Content-Encoding': 'aes128gcm',
			'Content-Type': 'application/octet-stream',
			TTL: String(ttlSeconds),
			Urgency: 'normal'
		},
		body
	});
}
