import { NextResponse } from "next/server";
import { WISH_MESSAGES, isValidChallengeScore, isWishId } from "@/lib/wish";
import { saveCreatorChallengeScore } from "@/lib/wish-store";

const MAX_BODY_BYTES = 1024;
const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

function errorResponse(error: string, status: number) {
  return NextResponse.json({ error }, { status, headers: NO_STORE_HEADERS });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!isWishId(id)) {
    return errorResponse(WISH_MESSAGES.boxNotFound, 404);
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return errorResponse(WISH_MESSAGES.scoreInvalid, 413);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse(WISH_MESSAGES.scoreInvalid, 400);
  }

  const score = (body as { score?: unknown } | null)?.score;
  if (!isValidChallengeScore(score)) {
    return errorResponse(WISH_MESSAGES.scoreInvalid, 400);
  }

  const result = await saveCreatorChallengeScore(id, score);

  if (result.status === "saved") {
    return NextResponse.json({ ok: true, score: result.score }, { headers: NO_STORE_HEADERS });
  }
  if (result.status === "already-set") {
    return NextResponse.json(
      { error: WISH_MESSAGES.challengeAlreadySaved, score: result.score },
      { status: 409, headers: NO_STORE_HEADERS },
    );
  }
  if (result.status === "missing") {
    return errorResponse(WISH_MESSAGES.boxNotFound, 404);
  }
  if (result.status === "invalid") {
    return errorResponse(WISH_MESSAGES.scoreInvalid, 400);
  }
  return errorResponse(WISH_MESSAGES.boxUnavailable, 503);
}
