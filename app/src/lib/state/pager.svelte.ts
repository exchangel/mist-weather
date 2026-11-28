export const PAGES = ['home', 'humidity', 'details'] as const;
export type PageName = (typeof PAGES)[number];

let current = $state(0);
let request = $state<{ page: number; anchor?: string } | null>(null);

export const pager = {
	get current() {
		return current;
	},
	set current(i: number) {
		current = i;
	},
	get request() {
		return request;
	}
};

/** Asks the pager to scroll to a page and optionally to an element id on it. */
export function goToPage(page: PageName, anchor?: string): void {
	request = { page: PAGES.indexOf(page), anchor };
}

export function clearPageRequest(): void {
	request = null;
}
