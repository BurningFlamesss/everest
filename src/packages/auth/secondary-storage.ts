import type { SecondaryStorage } from "better-auth";
import { createClient } from "redis";
import { serverEnv } from "#/env/server.ts";

/**
 * Redis-backed better-auth storage.
 *
 * With `rateLimit.storage: "secondary-storage"` this makes the sign-in and
 * password-reset limits global across every server instance. better-auth also
 * uses secondary storage for session records, so production Redis should run
 * with persistence (the compose service uses appendonly).
 *
 * Every call fails soft: if Redis is unreachable the auth flow continues and
 * the limiter falls back to its per-process memory default rather than
 * returning 500s.
 */
type RedisClient = ReturnType<typeof createClient>;

const INCREMENT_SCRIPT = `
local count = redis.call("INCR", KEYS[1])
if count == 1 then
  redis.call("EXPIRE", KEYS[1], ARGV[1])
end
return count
`;

let clientPromise: Promise<RedisClient | null> | null = null;

export async function getRedisClient(): Promise<RedisClient | null> {
	if (!serverEnv.REDIS_URL) return null;

	if (!clientPromise) {
		clientPromise = (async () => {
			const client = createClient({ url: serverEnv.REDIS_URL });
			client.on("error", (error: Error) => {
				console.error("Redis error:", error.message);
			});

			try {
				await client.connect();
				return client;
			} catch (error) {
				console.error(
					"Redis is unreachable; auth storage falls back to memory.",
					error instanceof Error ? error.message : error,
				);
				return null;
			}
		})();
	}

	return clientPromise;
}

export async function createRedisSecondaryStorage(): Promise<
	SecondaryStorage | undefined
> {
	const client = await getRedisClient();
	if (!client) return undefined;

	return {
		async get(key) {
			try {
				return await client.get(key);
			} catch {
				return null;
			}
		},
		async getAndDelete(key) {
			try {
				return await client.getDel(key);
			} catch {
				return null;
			}
		},
		async set(key, value, ttl) {
			try {
				if (ttl) {
					await client.set(key, value, { EX: ttl });
				} else {
					await client.set(key, value);
				}
			} catch {
				// Availability over strictness: a failed write only weakens caching.
			}
		},
		async delete(key) {
			try {
				await client.del(key);
			} catch {
				// Ignore.
			}
		},
		async increment(key, ttl) {
			if (!Number.isInteger(ttl) || ttl <= 0) {
				throw new TypeError("Redis increment TTL must be a positive integer");
			}

			try {
				const value = await client.eval(INCREMENT_SCRIPT, {
					keys: [key],
					arguments: [String(ttl)],
				});
				return Number(value);
			} catch {
				// Count 0 lets the request through, matching the memory fallback.
				return 0;
			}
		},
	};
}
