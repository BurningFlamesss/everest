import { createHash } from "node:crypto";
import { getRedisClient } from "#/packages/auth/secondary-storage.ts";

/**
 * Small fixed-window rate limiter for public endpoints.
 *
 * Redis is used when REDIS_URL is configured so the limit is shared by every
 * server instance; otherwise the counter lives in process memory (fine for a
 * single instance, weak behind a serverless fan-out).
 *
 * It fails open on a Redis error: the endpoint stays available and the memory
 * counter still applies, matching the fail-soft policy used by auth storage.
 */

const INCREMENT_SCRIPT = `
local count = redis.call("INCR", KEYS[1])
if count == 1 then
  redis.call("EXPIRE", KEYS[1], ARGV[1])
end
return count
`;

type MemoryEntry = { count: number; resetAt: number };
const memory = new Map<string, MemoryEntry>();
let lastPrune = 0;

function pruneMemory(now: number) {
	if (now - lastPrune < 60_000) return;
	lastPrune = now;

	for (const [key, entry] of memory) {
		if (entry.resetAt <= now) memory.delete(key);
	}
}

/** Stable, non-reversible key so raw addresses never reach the counter store. */
export function hashThrottleValue(value: string) {
	return createHash("sha256")
		.update(`${value}:${process.env.BETTER_AUTH_SECRET ?? "request-throttle"}`)
		.digest("hex")
		.slice(0, 32);
}

export async function consumeRateLimit(
	key: string,
	options: { limit: number; windowSeconds: number },
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
	const { limit, windowSeconds } = options;
	const now = Date.now();
	const memoryKey = `memory:${key}`;

	const hitMemory = () => {
		pruneMemory(now);

		const entry = memory.get(memoryKey);
		if (!entry || entry.resetAt <= now) {
			memory.set(memoryKey, { count: 1, resetAt: now + windowSeconds * 1000 });
			return { allowed: true, retryAfterSeconds: 0 };
		}

		entry.count += 1;
		if (entry.count > limit) {
			return {
				allowed: false,
				retryAfterSeconds: Math.ceil((entry.resetAt - now) / 1000),
			};
		}

		return { allowed: true, retryAfterSeconds: 0 };
	};

	const client = await getRedisClient();
	if (!client) return hitMemory();

	try {
		const count = Number(
			await client.eval(INCREMENT_SCRIPT, {
				keys: [key],
				arguments: [String(windowSeconds)],
			}),
		);

		if (count <= limit) return { allowed: true, retryAfterSeconds: 0 };

		const ttl = await client.ttl(key);

		return {
			allowed: false,
			retryAfterSeconds: ttl > 0 ? ttl : windowSeconds,
		};
	} catch {
		return hitMemory();
	}
}
