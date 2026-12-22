import { NextResponse } from "next/server";
import { Redis } from "@upstash/redis";
import { nanoid } from "nanoid";
import {
  WISH_MESSAGES,
  WISH_TTL_SECONDS,
  firstWishError,
  validateWishInput,
  type WishRecord,
} from "@/lib/wish";

const WISH_KEY_PREFIX = "wish:";
const WISH_ID_LENGTH = 8;
const MAX_ID_ATTEMPTS = 4;
const MAX_BODY_BYTES = 16_384;

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };
const UNAVAILABLE_MESSAGE = "এই মুহূর্তে উইশ সেভ করা যাচ্ছে না। একটু পরে আবার চেষ্টা করো।";

/** Reads Upstash credentials lazily so builds work without secrets and nothing throws at import time. */
function createRedis(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: WISH_MESSAGES.invalidBody },
      { status: 413, headers: NO_STORE_HEADERS },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: WISH_MESSAGES.invalidBody },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const result = validateWishInput(body);
  if (!result.ok) {
    // Only the Bangla message goes back; answer indexes are never echoed.
    return NextResponse.json(
      { error: firstWishError(result.errors) },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const redis = createRedis();
  if (!redis) {
    console.error("POST /api/wish: UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN is missing.");
    return NextResponse.json(
      { error: UNAVAILABLE_MESSAGE },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }

  const record: WishRecord = { ...result.data, createdAt: new Date().toISOString() };
  const serialized = JSON.stringify(record);

  try {
    for (let attempt = 0; attempt < MAX_ID_ATTEMPTS; attempt += 1) {
      const id = nanoid(WISH_ID_LENGTH);
      const stored = await redis.set(`${WISH_KEY_PREFIX}${id}`, serialized, {
        ex: WISH_TTL_SECONDS,
        nx: true,
      });
      if (stored === "OK") {
        return NextResponse.json({ id }, { headers: NO_STORE_HEADERS });
      }
    }
    console.error("POST /api/wish: could not allocate a unique id after several attempts.");
  } catch (error) {
    console.error("POST /api/wish: failed to store the wish in Upstash Redis.", error);
  }

  return NextResponse.json(
    { error: UNAVAILABLE_MESSAGE },
    { status: 503, headers: NO_STORE_HEADERS },
  );
}
