import { NextResponse } from "next/server";
import {
  WISH_MESSAGES,
  getPassScore,
  isWishId,
  scoreAnswers,
  validateAnswerSubmission,
} from "@/lib/wish";
import { getWishForScore } from "@/lib/wishes";
import { loadWish } from "@/lib/wish-store";

const MAX_BODY_BYTES = 4_096;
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
    return errorResponse(WISH_MESSAGES.answersInvalid, 413);
  }

  const loaded = await loadWish(id);
  if (loaded.status === "missing") {
    return errorResponse(WISH_MESSAGES.boxNotFound, 404);
  }
  if (loaded.status === "unavailable") {
    return errorResponse(WISH_MESSAGES.boxUnavailable, 503);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse(WISH_MESSAGES.answersInvalid, 400);
  }

  const validated = validateAnswerSubmission(body, loaded.record.questionIds);
  if (!validated.ok) {
    return errorResponse(validated.error, 400);
  }

  // Correct answers are compared here on the server and never sent back.
  const total = loaded.record.questionIds.length;
  const score = scoreAnswers(loaded.record, validated.answers);
  const passed = score >= getPassScore(total);

  if (passed) {
    // New wishes: server picks an automatic score-based wish.
    // Legacy wishes: keep the creator's original stored message for existing links.
    const scoreWish = getWishForScore(score);
    const legacyMessage =
      typeof loaded.record.message === "string" && loaded.record.message.trim().length > 0
        ? loaded.record.message
        : null;

    return NextResponse.json(
      {
        passed: true,
        score,
        total,
        message: legacyMessage ?? scoreWish.message,
        cardDesignId: loaded.record.cardDesignId,
        wishId: legacyMessage ? "legacy-stored" : scoreWish.id,
        wishTitle: legacyMessage ? "তোমার জন্য শুভেচ্ছা" : scoreWish.title,
        wishBadge: legacyMessage ? "বিশেষ বন্ধু" : scoreWish.badge,
        wishEmoji: legacyMessage ? "🎁" : scoreWish.emoji,
      },
      { headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    { passed: false, score, total },
    { headers: NO_STORE_HEADERS },
  );
}
