import { get, set } from 'idb-keyval';
import type { NormalTables } from './percentiles';

export type { NormalTables };

export interface NormalsRequest {
	latitude: number;
	longitude: number;
}

export type NormalsResponse =
	| { type: 'progress'; done: number; total: number }
	| { type: 'done'; tables: NormalTables }
	| { type: 'error'; message: string };

// Bump when the table layout or reference period changes.
const VERSION = 1;

function key(lat: number, lon: number): string {
	return `normals:v${VERSION}:${lat.toFixed(2)},${lon.toFixed(2)}`;
}

export async function loadNormals(lat: number, lon: number): Promise<NormalTables | undefined> {
	return get<NormalTables>(key(lat, lon));
}

/** Downloads 30 years of ERA5 once per location and keeps only the percentile tables. */
export function computeNormals(
	lat: number,
	lon: number,
	onProgress: (done: number, total: number) => void
): Promise<NormalTables> {
	return new Promise((resolve, reject) => {
		const worker = new Worker(new URL('./normals.worker.ts', import.meta.url), { type: 'module' });
		worker.onmessage = async (event: MessageEvent<NormalsResponse>) => {
			const msg = event.data;
			if (msg.type === 'progress') return onProgress(msg.done, msg.total);
			worker.terminate();
			if (msg.type === 'error') return reject(new Error(msg.message));
			await set(key(lat, lon), msg.tables);
			resolve(msg.tables);
		};
		worker.postMessage({ latitude: lat, longitude: lon } satisfies NormalsRequest);
	});
}
