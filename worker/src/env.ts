export interface Env {
	DB: D1Database;
	/** Origin of the web app, the only one allowed to call this worker. */
	APP_ORIGIN: string;
	VAPID_PUBLIC_KEY: string;
	VAPID_PRIVATE_KEY: string;
	/** VAPID contact; the app URL works and needs no e-mail address. */
	VAPID_SUBJECT: string;
}
