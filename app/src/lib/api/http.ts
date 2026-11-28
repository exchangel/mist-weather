export class HttpError extends Error {
	constructor(
		readonly status: number,
		url: string
	) {
		super(`${status} from ${new URL(url).host}`);
	}
}

// A stalled request on a weak connection should fall back to cached data, not hang.
const TIMEOUT_MS = 15_000;

export async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
	const timeout = AbortSignal.timeout(TIMEOUT_MS);
	const res = await fetch(url, { signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
	if (!res.ok) throw new HttpError(res.status, url);
	return (await res.json()) as T;
}

export function query(params: Record<string, string | number | boolean>): string {
	return new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString();
}
