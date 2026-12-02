import { createFileRoute } from "@tanstack/react-router";
import { requirePermission } from "@/lib/auth";
import { ensureDefaultPages, listWebsitePages } from "@/lib/website-content";

export const Route = createFileRoute("/api/website/pages")({
	server: {
		handlers: {
			GET: async ({ request }) => {
				try {
					await requirePermission(request, "website.view");
					await ensureDefaultPages();
					const pages = await listWebsitePages();
					return Response.json({ pages });
				} catch (error) {
					const message =
						error instanceof Error ? error.message : "Failed to fetch pages";
					const status =
						message === "Unauthorized"
							? 401
							: message === "Forbidden"
								? 403
								: 500;
					if (status === 500)
						console.error("Failed to fetch website pages:", error);
					return Response.json({ error: message }, { status });
				}
			},
		},
	},
});
