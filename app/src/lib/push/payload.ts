/** shape of every push message; shared by the worker, the service worker and the app. */
export interface PushPayload {
	title: string;
	body: string;
	/** same tag replaces an older notification instead of stacking. */
	tag: string;
	/** in-app path to open, e.g. `/#alerts`. */
	path: string;
}
