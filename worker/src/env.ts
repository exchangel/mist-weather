export interface Env {
	DB: D1Database;
	/** origin of the web app, the only one allowed to manage subscriptions. */
	APP_ORIGIN: string;
	/** extra origins, comma separated, that may read the weather API (/api/v1/...). */
	API_ORIGINS?: string;
	VAPID_PUBLIC_KEY: string;
	VAPID_PRIVATE_KEY: string;
	/** VAPID contact; the app URL works and needs no e-mail address. */
	VAPID_SUBJECT: string;
}
