import { describe, expect, it } from 'vitest';
import { encryptPayload, fromBase64Url, toBase64Url, vapidAuthorization } from './push';

// RFC 8291 section 5 and appendix A.
const RFC = {
	plaintext: 'V2hlbiBJIGdyb3cgdXAsIEkgd2FudCB0byBiZSBhIHdhdGVybWVsb24',
	asPublic:
		'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8',
	asPrivate: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw',
	uaPublic:
		'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',
	salt: 'DGv6ra1nlYgDCS1FRnbzlw',
	auth: 'BTBZMqHH6r4Tts7J_aSIgg',
	header:
		'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8',
	ciphertext: '8pfeW0KbunFT06SuDKoJH9Ql87S1QUrdirN6GcG7sFz1y1sqLgVi1VhjVkHsUoEsbI_0LpXMuGvnzQ'
};

describe('web push encryption', () => {
	it('reproduces the RFC 8291 example', async () => {
		const body = await encryptPayload(
			fromBase64Url(RFC.plaintext),
			fromBase64Url(RFC.uaPublic),
			fromBase64Url(RFC.auth),
			{
				salt: fromBase64Url(RFC.salt),
				serverKeys: {
					privateKey: fromBase64Url(RFC.asPrivate),
					publicKey: fromBase64Url(RFC.asPublic)
				}
			}
		);
		expect(toBase64Url(body.slice(0, 86))).toBe(RFC.header);
		expect(toBase64Url(body.slice(86))).toBe(RFC.ciphertext);
	});

	it('uses fresh keys and salt by default', async () => {
		const args = [
			fromBase64Url(RFC.plaintext),
			fromBase64Url(RFC.uaPublic),
			fromBase64Url(RFC.auth)
		] as const;
		const a = await encryptPayload(...args);
		const b = await encryptPayload(...args);
		expect(toBase64Url(a)).not.toBe(toBase64Url(b));
	});
});

describe('vapid', () => {
	it('signs a verifiable ES256 token for the push service origin', async () => {
		const pair = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
			'sign',
			'verify'
		])) as CryptoKeyPair;
		const jwk = (await crypto.subtle.exportKey('jwk', pair.privateKey)) as JsonWebKey;
		const publicRaw = new Uint8Array(
			(await crypto.subtle.exportKey('raw', pair.publicKey)) as ArrayBuffer
		);
		const vapid = {
			publicKey: toBase64Url(publicRaw),
			privateKey: jwk.d!,
			subject: 'https://example.org'
		};

		const header = await vapidAuthorization('https://push.example.net/send/abc', vapid, 0);
		const match = /^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/.exec(header)!;
		const claims = JSON.parse(new TextDecoder().decode(fromBase64Url(match[2]))) as Record<
			string,
			unknown
		>;
		expect(claims).toEqual({
			aud: 'https://push.example.net',
			exp: 43200,
			sub: 'https://example.org'
		});
		expect(match[4]).toBe(vapid.publicKey);

		const valid = await crypto.subtle.verify(
			{ name: 'ECDSA', hash: 'SHA-256' },
			pair.publicKey,
			fromBase64Url(match[3]),
			new TextEncoder().encode(`${match[1]}.${match[2]}`)
		);
		expect(valid).toBe(true);
	});
});
