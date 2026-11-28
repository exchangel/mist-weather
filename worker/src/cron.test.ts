import { describe, expect, it } from 'vitest';
import type { Activity } from '../../app/src/lib/activities';
import { dueOccurrences, sendTime } from './cron';

const run: Activity = {
	id: 'run',
	label: 'Run',
	days: [0],
	start: '07:00',
	end: '08:00',
	notify: 'before',
	minutesBefore: 60,
	eveningTime: '20:00'
};

// Monday 2026-01-12, 07:00 in Berlin is 06:00 UTC.
const START = Date.UTC(2026, 0, 12, 6) / 1000;
const TZ = 'Europe/Berlin';

describe('notification timing', () => {
	it('sends a set time before the start', () => {
		const [o] = dueOccurrences([run], START - 3600, TZ);
		expect(o.start).toBe(START);
		expect(sendTime(o, TZ)).toBe(START - 3600);
	});

	it('sends the evening before at the chosen local time', () => {
		const evening = { ...run, notify: 'evening' as const };
		// Sunday 20:00 in Berlin is 19:00 UTC.
		const at = Date.UTC(2026, 0, 11, 19) / 1000;
		const [o] = dueOccurrences([evening], at + 120, TZ);
		expect(sendTime(o, TZ)).toBe(at);
	});

	it('tolerates one late cron run but not stale ones', () => {
		expect(dueOccurrences([run], START - 3600 + 15 * 60, TZ)).toHaveLength(1);
		expect(dueOccurrences([run], START - 3600 + 30 * 60, TZ)).toHaveLength(0);
		expect(dueOccurrences([run], START - 3600 - 60, TZ)).toHaveLength(0);
	});

	it('ignores activities without notifications', () => {
		expect(dueOccurrences([{ ...run, notify: 'off' }], START - 3600, TZ)).toHaveLength(0);
	});
});
