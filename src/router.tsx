import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";
import { getContext } from "./integrations/tanstack-query/root-provider";
import { routeTree } from "./routeTree.gen";
import type { MyRouterContext } from "./types/router-context";

export function getRouter() {
	const context = getContext();

	const router = createTanStackRouter({
		routeTree,
		context: {
			...context,
			session: null,
		} satisfies MyRouterContext,
		scrollRestoration: true,
		// Hovering a link preloads its route data; a route visited in the last
		// 30s is reused instead of re-running its loaders, so navigation is
		// instant both ways.
		defaultPreload: "intent",
		defaultPreloadStaleTime: 30_000,
		defaultPreloadDelay: 40,
		defaultStaleTime: 30_000,
		defaultGcTime: 1000 * 60 * 30,
	});

	setupRouterSsrQueryIntegration({ router, queryClient: context.queryClient });

	return router;
}

declare module "@tanstack/react-router" {
	interface Register {
		router: ReturnType<typeof getRouter>;
	}
}
