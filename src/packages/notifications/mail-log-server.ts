import { createServerFn } from "@tanstack/react-start";
import { auth } from "#/packages/auth/auth.ts";
import {
	AuthorizationError,
	isManagementUser,
} from "#/packages/auth/permissions.ts";
import { prisma } from "#/packages/db/index.ts";

export const getMailLogFn = createServerFn().handler(async () => {
	try {
		const { getRequestHeaders } = await import("@tanstack/react-start/server");
		const session = await auth.api.getSession({ headers: getRequestHeaders() });

		if (!session?.user?.id) {
			throw new AuthorizationError("Please sign in to continue");
		}

		// Mail logs expose every recipient address and subject, so they are
		// restricted to administrators rather than the MANAGE_DASHBOARD permission
		// that every staff account holds by default.
		if (!(await isManagementUser(session.user.id))) {
			throw new AuthorizationError("You cannot view the mail log.");
		}

		const entries = await prisma.mailLog.findMany({
			orderBy: { createdAt: "desc" },
			take: 100,
		});

		return { success: true as const, entries };
	} catch (error) {
		return {
			success: false as const,
			error: error instanceof Error ? error.message : "Something went wrong",
			entries: [],
		};
	}
});
