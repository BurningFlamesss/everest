import { createFileRoute, Outlet } from "@tanstack/react-router";
import { PageShell } from "#/templates/modern/components/layout/PageShell";

/**
 * The shared public layout. Every top-level public route (/, /about, /courses,
 * /facilities, /gallery, /calendar, /contact) nests under this pathless route
 * so the sidebar, notice ticker and footer are rendered once from here instead
 * of being imported per page.
 *
 * Every page uses the default frame, so the whole content column — the
 * landing hero included — shifts with the sidebar's `--nav-w` when it opens
 * or collapses.
 */
export const Route = createFileRoute("/_public")({
	component: PublicLayoutRoute,
});

function PublicLayoutRoute() {
	return (
		<PageShell>
			<Outlet />
		</PageShell>
	);
}
