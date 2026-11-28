import { archiveChunkUrls, fetchArchiveChunk, NORMAL_VARIABLES } from '../api/archive';
import { utcOffset } from '../time';
import { buildTable, calendarDay, DAYS, HOURS } from './percentiles';
import type { NormalsRequest, NormalsResponse } from './normals';

const DAY = 86400;

function post(message: NormalsResponse) {
	postMessage(message);
}

onmessage = async (event: MessageEvent<NormalsRequest>) => {
	const { latitude, longitude } = event.data;
	try {
		const buckets = Object.fromEntries(
			NORMAL_VARIABLES.map((v) => [v, Array.from({ length: DAYS * HOURS }, () => [] as number[])])
		);
		const urls = archiveChunkUrls(latitude, longitude);
		for (const [i, url] of urls.entries()) {
			const { timezone, data } = await fetchArchiveChunk(url);
			// One Intl lookup per day instead of per hour keeps 260k samples fast.
			let offsetDay = -1;
			let offset = 0;
			data.time.forEach((t, j) => {
				const utcDay = Math.floor(t / DAY);
				if (utcDay !== offsetDay) {
					offsetDay = utcDay;
					offset = utcOffset(utcDay * DAY + DAY / 2, timezone);
				}
				const local = new Date((t + offset) * 1000);
				const slot =
					calendarDay(local.getUTCMonth() + 1, local.getUTCDate()) * HOURS + local.getUTCHours();
				for (const v of NORMAL_VARIABLES) {
					const value = data[v][j];
					if (value !== null) buckets[v][slot].push(value);
				}
			});
			post({ type: 'progress', done: i + 1, total: urls.length });
		}
		const tables = Object.fromEntries(NORMAL_VARIABLES.map((v) => [v, buildTable(buckets[v])]));
		post({ type: 'done', tables } as NormalsResponse);
	} catch (error) {
		post({ type: 'error', message: error instanceof Error ? error.message : String(error) });
	}
};
