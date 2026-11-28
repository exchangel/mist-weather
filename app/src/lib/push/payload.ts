/** Shape of every push message; shared by the worker, the service worker and the app. */
export interface PushPayload {
	title: string;
	body: string;
	/** Same tag replaces an older notification instead of stacking. */
	tag: string;
	/** In-app path to open, e.g. `/#alerts`. */
	path: string;
}
