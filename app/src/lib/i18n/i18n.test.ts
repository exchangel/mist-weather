import { expect, it } from 'vitest';
import de from './de.json';
import en from './en.json';
import tr from './tr.json';

type Dict = { [key: string]: string | Dict };

function keys(dict: Dict, prefix = ''): string[] {
	return Object.entries(dict).flatMap(([k, v]) =>
		typeof v === 'string' ? [prefix + k] : keys(v, `${prefix}${k}.`)
	);
}

function placeholders(dict: Dict): Record<string, string> {
	const out: Record<string, string> = {};
	const walk = (d: Dict, prefix: string) => {
		for (const [k, v] of Object.entries(d)) {
			if (typeof v === 'string') out[prefix + k] = (v.match(/\{\w+\}/g) ?? []).sort().join();
			else walk(v, `${prefix}${k}.`);
		}
	};
	walk(dict, '');
	return out;
}

it('has the same keys in every language', () => {
	const reference = keys(en).sort();
	expect(keys(de).sort()).toEqual(reference);
	expect(keys(tr).sort()).toEqual(reference);
});

it('uses the same placeholders in every language', () => {
	const reference = placeholders(en);
	expect(placeholders(de)).toEqual(reference);
	expect(placeholders(tr)).toEqual(reference);
});
