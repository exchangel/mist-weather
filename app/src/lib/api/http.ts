export class HttpError extends Error {
	constructor(
		readonly status: number,
		url: string
	) {
		super(`${status} from ${new URL(url).host}`);
	}
}

export async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
	const res = await fetch(url, { signal });
	if (!res.ok) throw new HttpError(res.status, url);
	return (await res.json()) as T;
}

export function query(params: Record<string, string | number | boolean>): string {
	return new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString();
}
