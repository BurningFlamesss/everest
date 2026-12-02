import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { auth } from "#/packages/auth/auth.ts";
import {
	AuthorizationError,
	hasPermission,
	requirePermission,
} from "#/packages/auth/permissions.ts";
import {
	createGuardianInvite,
	createStaffInvite,
	createStudentInvite,
	InviteError,
	listInvites,
	resendInviteEmail,
	revokeInvite,
} from "#/packages/invite/invite-service.ts";
import { isMailConfigured } from "#/packages/notifications/mail.ts";
import {
	listDirectoryPage,
	MAX_DIRECTORY_PAGE_SIZE,
} from "#/packages/people/directory-service.ts";

async function getCurrentUser() {
	const { getRequestHeaders } = await import("@tanstack/react-start/server");
	const session = await auth.api.getSession({ headers: getRequestHeaders() });

	if (!session?.user?.id) {
		throw new AuthorizationError("Please sign in to continue");
	}

	await requirePermission(session.user.id, "MANAGE_INVITES");

	return session.user;
}

/**
 * Inviting an administrator grants every permission except MANAGE_PERMISSIONS.
 * MANAGE_INVITES alone is not enough: only a user who can already manage
 * permissions (a super administrator by default) may mint an ADMIN account.
 */
async function assertCanGrantAdminRole(actorId: string) {
	if (!(await hasPermission(actorId, "MANAGE_PERMISSIONS"))) {
		throw new AuthorizationError(
			"Only a super administrator can invite administrators.",
		);
	}
}

function toActionError(error: unknown) {
	if (error instanceof InviteError) {
		return { success: false as const, error: error.message, code: error.code };
	}

	if (error instanceof AuthorizationError) {
		return {
			success: false as const,
			error: error.message,
			code: "UNAUTHORIZED",
		};
	}

	console.error("Invite action failed:", error);

	return {
		success: false as const,
		error: error instanceof Error ? error.message : "Something went wrong",
		code: "INTERNAL_ERROR",
	};
}

const emailSchema = z.string().trim().email("Enter a valid email address");

const staffInviteSchema = z.object({
	name: z.string().trim().min(1, "Name is required"),
	email: emailSchema,
	designation: z.string().trim().optional(),
	department: z.string().trim().optional(),
	employeeId: z.string().trim().optional(),
	role: z.enum(["STAFF", "ADMIN"]).optional(),
	sendEmail: z.boolean().optional(),
});

export const createStaffInviteAction = createServerFn()
	.validator(staffInviteSchema)
	.handler(async ({ data }) => {
		try {
			const actor = await getCurrentUser();
			if (data.role === "ADMIN") await assertCanGrantAdminRole(actor.id);
			const invite = await createStaffInvite(data);

			return { success: true as const, invite };
		} catch (error) {
			return toActionError(error);
		}
	});

const studentInviteSchema = z.object({
	name: z.string().trim().min(1, "Name is required"),
	email: emailSchema,
	admissionNo: z.string().trim().optional(),
	rollNo: z.string().trim().optional(),
	grade: z.string().trim().optional(),
	section: z.string().trim().optional(),
	joinedAt: z.string().trim().optional(),
	sendEmail: z.boolean().optional(),
});

export const createStudentInviteAction = createServerFn()
	.validator(studentInviteSchema)
	.handler(async ({ data }) => {
		try {
			await getCurrentUser();
			const invite = await createStudentInvite(data);

			return { success: true as const, invite };
		} catch (error) {
			return toActionError(error);
		}
	});

const guardianInviteSchema = z.object({
	name: z.string().trim().min(1, "Name is required"),
	email: emailSchema,
	studentId: z.string().trim().min(1, "Student is required"),
	relation: z.string().trim().optional(),
	isPrimary: z.boolean().optional(),
	sendEmail: z.boolean().optional(),
});

export const createGuardianInviteAction = createServerFn()
	.validator(guardianInviteSchema)
	.handler(async ({ data }) => {
		try {
			await getCurrentUser();
			const invite = await createGuardianInvite(data);

			return { success: true as const, invite };
		} catch (error) {
			return toActionError(error);
		}
	});

const listInvitesSchema = z
	.object({
		type: z.enum(["STAFF", "STUDENT", "GUARDIAN"]).optional(),
		includeUsed: z.boolean().optional(),
		search: z.string().trim().optional(),
	})
	.optional();

export const listInvitesAction = createServerFn()
	.validator(listInvitesSchema)
	.handler(async ({ data }) => {
		try {
			await getCurrentUser();
			const invites = await listInvites(data ?? {});

			return { success: true as const, invites };
		} catch (error) {
			return toActionError(error);
		}
	});

const revokeInviteSchema = z.object({
	id: z.string().min(1),
	type: z.enum(["STAFF", "STUDENT", "GUARDIAN"]),
});

export const revokeInviteAction = createServerFn()
	.validator(revokeInviteSchema)
	.handler(async ({ data }) => {
		try {
			await getCurrentUser();
			await revokeInvite(data);

			return { success: true as const };
		} catch (error) {
			return toActionError(error);
		}
	});

/**
 * Re-send the activation email for an open invitation, keeping its token so
 * links already shared by SMS/WhatsApp keep working.
 */
export const resendInviteAction = createServerFn()
	.validator(revokeInviteSchema)
	.handler(async ({ data }) => {
		try {
			await getCurrentUser();
			const result = await resendInviteEmail(data);

			return { success: true as const, ...result };
		} catch (error) {
			return toActionError(error);
		}
	});

/**
 * Whether transactional email is configured. The invitation screens use this
 * to gate the "send email" toggles and point admins at the CSV/SMS fallback.
 */
export const getMailStatusFn = createServerFn().handler(async () => {
	try {
		await getCurrentUser();

		return {
			success: true as const,
			mailConfigured: isMailConfigured(),
		};
	} catch (error) {
		return { success: false as const, mailConfigured: false };
	}
});

const importRowSchema = z.record(z.string(), z.union([z.string(), z.null()]));

const importStudentsSchema = z.object({
	rows: z.array(importRowSchema).min(1).max(500),
	sendEmail: z.boolean().optional(),
});

export const importStudentsAction = createServerFn()
	.validator(importStudentsSchema)
	.handler(async ({ data }) => {
		try {
			await getCurrentUser();

			const created: Array<{
				name: string;
				email: string;
				token: string;
				url: string;
				emailSent: boolean;
				emailError?: string;
			}> = [];
			const errors: Array<{ row: number; email: string; message: string }> = [];
			const seen = new Set<string>();

			for (const [index, row] of data.rows.entries()) {
				const name = row.name?.trim() ?? "";
				const email = row.email?.trim().toLowerCase() ?? "";

				if (!name || !email) {
					errors.push({
						row: index + 1,
						email,
						message: "Name and email are required",
					});
					continue;
				}

				if (seen.has(email)) {
					errors.push({
						row: index + 1,
						email,
						message: "Duplicate email in this file",
					});
					continue;
				}

				seen.add(email);

				try {
					const invite = await createStudentInvite({
						name,
						email,
						admissionNo: row.admissionNo ?? undefined,
						rollNo: row.rollNo ?? undefined,
						grade: row.grade ?? undefined,
						section: row.section ?? undefined,
						joinedAt: row.joinedAt ?? undefined,
						sendEmail: data.sendEmail,
					});

					created.push({
						name: invite.user.name,
						email: invite.user.email,
						token: invite.token,
						url: invite.url,
						emailSent: invite.emailSent,
						emailError: invite.emailError,
					});
				} catch (error) {
					errors.push({
						row: index + 1,
						email,
						message:
							error instanceof Error
								? error.message
								: "Could not create invite",
					});
				}
			}

			return {
				success: true as const,
				created,
				errors,
			};
		} catch (error) {
			return toActionError(error);
		}
	});

const importStaffSchema = z.object({
	rows: z.array(importRowSchema).min(1).max(500),
	sendEmail: z.boolean().optional(),
});

export const importStaffAction = createServerFn()
	.validator(importStaffSchema)
	.handler(async ({ data }) => {
		try {
			const actor = await getCurrentUser();
			if (data.rows.some((row) => row.role === "ADMIN")) {
				await assertCanGrantAdminRole(actor.id);
			}

			const created: Array<{
				name: string;
				email: string;
				token: string;
				url: string;
				emailSent: boolean;
				emailError?: string;
			}> = [];
			const errors: Array<{ row: number; email: string; message: string }> = [];
			const seen = new Set<string>();

			for (const [index, row] of data.rows.entries()) {
				const name = row.name?.trim() ?? "";
				const email = row.email?.trim().toLowerCase() ?? "";

				if (!name || !email) {
					errors.push({
						row: index + 1,
						email,
						message: "Name and email are required",
					});
					continue;
				}

				if (seen.has(email)) {
					errors.push({
						row: index + 1,
						email,
						message: "Duplicate email in this file",
					});
					continue;
				}

				seen.add(email);

				try {
					const invite = await createStaffInvite({
						name,
						email,
						designation: row.designation ?? undefined,
						department: row.department ?? undefined,
						employeeId: row.employeeId ?? undefined,
						role: row.role === "ADMIN" ? "ADMIN" : "STAFF",
						sendEmail: data.sendEmail,
					});

					created.push({
						name: invite.user.name,
						email: invite.user.email,
						token: invite.token,
						url: invite.url,
						emailSent: invite.emailSent,
						emailError: invite.emailError,
					});
				} catch (error) {
					errors.push({
						row: index + 1,
						email,
						message:
							error instanceof Error
								? error.message
								: "Could not create invite",
					});
				}
			}

			return {
				success: true as const,
				created,
				errors,
			};
		} catch (error) {
			return toActionError(error);
		}
	});

const directorySchema = z
	.object({
		tab: z.enum(["students", "staff", "guardians"]).optional(),
		search: z.string().trim().max(100).optional(),
		page: z.number().int().min(1).optional(),
		pageSize: z.number().int().min(1).max(MAX_DIRECTORY_PAGE_SIZE).optional(),
	})
	.optional();

export const listDirectoryAction = createServerFn()
	.validator(directorySchema)
	.handler(async ({ data }) => {
		try {
			await getCurrentUser();

			const page = await listDirectoryPage(data ?? {});

			return { success: true as const, ...page };
		} catch (error) {
			return toActionError(error);
		}
	});
