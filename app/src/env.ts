import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	PUBLIC_PUSH_URL: {
		public: true,
		static: true,
		description: 'Base URL of the notification worker. Empty disables push.',
		schema: (value) => value ?? ''
	},
	PUBLIC_VAPID_KEY: {
		public: true,
		static: true,
		description: 'VAPID public key (base64url) matching the worker secret.',
		schema: (value) => value ?? ''
	}
});
