import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("#/packages/auth/secondary-storage.ts", () => ({
	getRedisClient: async () => null,
}));

const { consumeRateLimit } = await import("./request-throttle.ts");

const options = { limit: 2, windowSeconds: 60 };

describe("consumeRateLimit (memory fallback)", () => {
	beforeEach(() => {
		vi.useRealTimers();
	});

	it("allows up to the limit and then blocks", async () => {
		const key = `test-${Math.random()}`;

		await expect(consumeRateLimit(key, options)).resolves.toMatchObject({
			allowed: true,
		});
		await expect(consumeRateLimit(key, options)).resolves.toMatchObject({
			allowed: true,
		});
		await expect(consumeRateLimit(key, options)).resolves.toMatchObject({
			allowed: false,
		});
	});

	it("reports a retry window and resets after it", async () => {
		vi.useFakeTimers();
		const key = `test-${Math.random()}`;

		await consumeRateLimit(key, options);
		await consumeRateLimit(key, options);

		const blocked = await consumeRateLimit(key, options);
		expect(blocked.allowed).toBe(false);
		expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

		vi.advanceTimersByTime(61_000);

		await expect(consumeRateLimit(key, options)).resolves.toMatchObject({
			allowed: true,
		});
	});
});
