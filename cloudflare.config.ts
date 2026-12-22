import { defineConfig } from "cf/config";

/**
 * Secret-like files were detected but not read or migrated: .env, .env.example, .env.root. Only `secrets.required` entries are migrated.
 * @see https://developers.cloudflare.com/workers/configuration/secrets/
 */

export default defineConfig({
	worker: {
		name: "schaerweb",
		compatibilityDate: "2026-12-22",
		assets: {
			htmlHandling: "force-trailing-slash",
			notFoundHandling: "404-page",
		},
	},
});
