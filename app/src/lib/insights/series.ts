const HOUR = 3600;

/** Index of the hour slot containing `t`, or -1 when outside the series. */
export function hourIndex(times: number[], t: number): number {
	if (times.length === 0 || t < times[0] || t >= times[times.length - 1] + HOUR) return -1;
	return Math.min(times.length - 1, Math.floor((t - times[0]) / HOUR));
}

export function slice(values: number[], start: number, count: number): number[] {
	return values.slice(Math.max(0, start), Math.max(0, start + count));
}

const finite = (xs: number[]) => xs.filter((x) => Number.isFinite(x));

export function max(xs: number[]): number {
	const f = finite(xs);
	return f.length ? Math.max(...f) : NaN;
}

export function min(xs: number[]): number {
	const f = finite(xs);
	return f.length ? Math.min(...f) : NaN;
}

export function sum(xs: number[]): number {
	return finite(xs).reduce((s, x) => s + x, 0);
}

export function mean(xs: number[]): number {
	const f = finite(xs);
	return f.length ? sum(f) / f.length : NaN;
}
