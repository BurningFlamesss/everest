import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { tanstackStartCookies } from "better-auth/tanstack-start";
import { serverEnv } from "#/env/server.ts";
import { renderMailTemplate, sendMail } from "#/packages/notifications/mail.ts";
import { createRedisSecondaryStorage } from "./secondary-storage.ts";

const { prisma } = await import("../db/index");

const secondaryStorage = await createRedisSecondaryStorage();

export const auth = betterAuth({
	secondaryStorage,
	rateLimit: secondaryStorage
		? { enabled: true, storage: "secondary-storage" }
		: undefined,
	database: prismaAdapter(prisma, {
		provider: "postgresql",
	}),

	emailAndPassword: {
		enabled: true,
		// The portal is invitation-only: accounts are created by the invite
		// activation flow, never by the public sign-up endpoint.
		disableSignUp: true,
		requireEmailVerification: false,
		revokeSessionsOnPasswordReset: true,

		async sendResetPassword({ user, url }) {
			await sendMail({
				to: user.email,
				subject: "Reset your password",
				html: renderMailTemplate({
					title: "Reset your password",
					body: [
						`Hi ${user.name},`,
						"We received a request to reset the password for your account.",
						"This link is valid for 20 minutes. If you did not request a reset, you can ignore this email.",
					],
					actionLabel: "Choose a new password",
					actionUrl: url,
				}),
			});
		},
		resetPasswordTokenExpiresIn: 20 * 60,

		onExistingUserSignUp: async ({ user }) => {
			await sendMail({
				to: user.email,
				subject: "Sign-up attempt with your email",
				html: renderMailTemplate({
					title: "Sign-up attempt",
					body: [
						"Someone tried to create an account using your email address.",
						"If this was you, try signing in instead. If not, you can safely ignore this email.",
					],
				}),
			});
		},
	},

	emailVerification: {
		autoSignInAfterVerification: true,
		sendOnSignUp: true,
		async sendVerificationEmail({ user, url }) {
			await sendMail({
				to: user.email,
				subject: "Verify your email address",
				html: renderMailTemplate({
					title: `Welcome, ${user.name}`,
					body: [
						"Confirm your email address to finish setting up your account.",
						"This link is valid for 20 minutes.",
					],
					actionLabel: "Verify my email",
					actionUrl: url,
				}),
			});
		},
		expiresIn: 20 * 60,
	},

	baseURL: serverEnv.APP_URL,

	plugins: [tanstackStartCookies()],
});
