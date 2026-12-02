import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import { devtools } from "@tanstack/devtools-vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";

import viteReact, { reactCompilerPreset } from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

/**
 * Baseline security headers for the production build.
 *
 * `script-src` still allows inline scripts because TanStack Start emits its
 * hydration payload inline; the sanitiser remains the primary XSS control.
 * Tighten this with nonces if the renderer starts supporting them.
 */
const CONTENT_SECURITY_POLICY = [
	"default-src 'self'",
	"script-src 'self' 'unsafe-inline'",
	"style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
	"font-src 'self' data: https://fonts.gstatic.com",
	"img-src 'self' data: blob: https:",
	"media-src 'self' https:",
	"connect-src 'self'",
	"frame-src https://www.google.com https://maps.google.com",
	"worker-src 'self' blob:",
	"object-src 'none'",
	"base-uri 'self'",
	"form-action 'self'",
	"frame-ancestors 'none'",
].join("; ");

const config = defineConfig(({ mode }) => ({
	resolve: { tsconfigPaths: true },
	ssr: {
		external: ["@prisma/client", "@prisma/client-runtime-utils"],
	},
	plugins: [
		devtools(),
		tailwindcss(),
		tanstackStart(),
		viteReact(),
		babel({ presets: [reactCompilerPreset()] }),
		nitro({
			preset: process.env.NITRO_PRESET ?? "vercel",
			routeRules:
				mode === "production"
					? {
							"/**": {
								headers: {
									"content-security-policy": CONTENT_SECURITY_POLICY,
									"x-content-type-options": "nosniff",
									"x-frame-options": "DENY",
									"referrer-policy": "strict-origin-when-cross-origin",
									"permissions-policy":
										"camera=(), microphone=(), geolocation=()",
									"strict-transport-security": "max-age=31536000",
								},
							},
						}
					: {},
		}),
	],
}));

export default config;
