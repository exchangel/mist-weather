import de from './de.json';
import en from './en.json';
import tr from './tr.json';

export const LANGUAGES = ['en', 'de', 'tr'] as const;
export type Language = (typeof LANGUAGES)[number];

type Dict = { [key: string]: string | Dict };
const DICTS: Record<Language, Dict> = { en, de, tr };

export function deviceLanguage(): Language {
	const preferred = typeof navigator === 'undefined' ? [] : navigator.languages;
	for (const tag of preferred) {
		const base = tag.slice(0, 2).toLowerCase();
		if ((LANGUAGES as readonly string[]).includes(base)) return base as Language;
	}
	return 'en';
}

let current = $state<Language>('en');

export const i18n = {
	get language(): Language {
		return current;
	},
	set language(value: Language) {
		current = value;
		if (typeof document !== 'undefined') document.documentElement.lang = value;
	}
};

function lookup(dict: Dict, key: string): string | Dict | undefined {
	let node: string | Dict | undefined = dict;
	for (const part of key.split('.')) {
		if (typeof node !== 'object') return undefined;
		node = node[part];
	}
	return node;
}

type Params = Record<string, string | number>;

/**
 * Translates a dotted key. A node with `one`/`other` children is a plural form chosen by
 * `params.count`. Falls back to English, then to the key itself so gaps are visible.
 */
export function t(key: string, params: Params = {}): string {
	let node = lookup(DICTS[current], key) ?? lookup(DICTS.en, key);
	if (node && typeof node === 'object') {
		const rule = new Intl.PluralRules(current).select(Number(params.count ?? 0));
		node = node[rule] ?? node.other;
	}
	if (typeof node !== 'string') return key;
	return node.replace(/\{(\w+)\}/g, (_, name: string) => String(params[name] ?? `{${name}}`));
}

export function dictionary(language: Language): Dict {
	return DICTS[language];
}
