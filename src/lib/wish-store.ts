// Server-side access to stored wishes in Upstash Redis. Never import from client components.
import { Redis } from "@upstash/redis";
import { isValidChallengeScore, isWishId, parseStoredWish, type WishRecord } from "@/lib/wish";

const WISH_KEY_PREFIX = "wish:";

/** Reads Upstash credentials lazily so builds work without secrets and nothing throws at import time. */
export function createRedis(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}

export type LoadWishResult =
  | { status: "found"; record: WishRecord }
  | { status: "missing" }
  | { status: "unavailable" };

export type SaveChallengeScoreResult =
  | { status: "saved"; score: number }
  | { status: "missing" }
  | { status: "already-set"; score: number }
  | { status: "invalid" }
  | { status: "unavailable" };

/**
 * Loads a wish by its short id. A malformed id, an unknown key or an expired
 * key (removed by Redis TTL) all count as "missing"; Redis/network problems
 * and missing configuration count as "unavailable".
 */
export async function loadWish(id: string): Promise<LoadWishResult> {
  if (!isWishId(id)) return { status: "missing" };

  const redis = createRedis();
  if (!redis) {
    console.error("Wish lookup: UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN is missing.");
    return { status: "unavailable" };
  }

  try {
    const raw: unknown = await redis.get(`${WISH_KEY_PREFIX}${id}`);
    if (raw === null || raw === undefined) return { status: "missing" };
    const record = parseStoredWish(raw);
    if (!record) return { status: "missing" };
    return { status: "found", record };
  } catch (error) {
    console.error("Wish lookup: failed to read from Upstash Redis.", error);
    return { status: "unavailable" };
  }
}

const WISH_TTL_FALLBACK_SECONDS = 60 * 24 * 60 * 60;

/**
 * Saves the creator's challenge score once. Preserves the record's remaining TTL.
 * Does not overwrite an existing finalized score.
 */
export async function saveCreatorChallengeScore(
  id: string,
  score: number,
): Promise<SaveChallengeScoreResult> {
  if (!isWishId(id) || !isValidChallengeScore(score)) return { status: "invalid" };

  const redis = createRedis();
  if (!redis) {
    console.error("Challenge score save: UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN is missing.");
    return { status: "unavailable" };
  }

  const key = `${WISH_KEY_PREFIX}${id}`;

  try {
    const raw: unknown = await redis.get(key);
    if (raw === null || raw === undefined) return { status: "missing" };
    const record = parseStoredWish(raw);
    if (!record) return { status: "missing" };

    if (typeof record.creatorChallengeScore === "number") {
      return { status: "already-set", score: record.creatorChallengeScore };
    }

    const ttl = await redis.ttl(key);
    const ex = typeof ttl === "number" && ttl > 0 ? ttl : WISH_TTL_FALLBACK_SECONDS;

    const next: WishRecord = { ...record, creatorChallengeScore: score };
    const serialized = JSON.stringify(next);

    // Re-read to reduce accidental overwrite window.
    const currentRaw: unknown = await redis.get(key);
    if (currentRaw === null || currentRaw === undefined) return { status: "missing" };
    const current = parseStoredWish(currentRaw);
    if (!current) return { status: "missing" };
    if (typeof current.creatorChallengeScore === "number") {
      return { status: "already-set", score: current.creatorChallengeScore };
    }

    await redis.set(key, serialized, { ex });
    return { status: "saved", score };
  } catch (error) {
    console.error("Challenge score save: failed to update Upstash Redis.", error);
    return { status: "unavailable" };
  }
}
