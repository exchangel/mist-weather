-- Only what is needed to send notifications; no IP addresses or identifiers beyond the push endpoint.
CREATE TABLE IF NOT EXISTS subscriptions (
	endpoint TEXT PRIMARY KEY,
	p256dh TEXT NOT NULL,
	auth TEXT NOT NULL,
	latitude REAL NOT NULL,
	longitude REAL NOT NULL,
	country_code TEXT,
	timezone TEXT NOT NULL,
	language TEXT NOT NULL,
	activities TEXT NOT NULL,
	alert_min TEXT NOT NULL,
	updated_at INTEGER NOT NULL
);

-- One row per delivered notification, so retries and overlapping cron runs never send twice.
CREATE TABLE IF NOT EXISTS sent (
	endpoint TEXT NOT NULL,
	key TEXT NOT NULL,
	sent_at INTEGER NOT NULL,
	PRIMARY KEY (endpoint, key)
);
