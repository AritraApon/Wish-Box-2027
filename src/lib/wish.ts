// Shared wish helpers and server-side validation. Safe to import on client and server.

import { isCardDesignId, type CardDesignId } from "@/lib/cards";
import { getQuestionById, type Question } from "@/lib/questions";

/** New wishes require exactly this many questions. */
export const QUESTION_COUNT = 10;
/** Default passing score for new (10-question) wishes. */
export const PASS_SCORE = 7;

/** Legacy wishes created before the 10-question upgrade remain playable. */
export const LEGACY_QUESTION_COUNT = 3;
export const LEGACY_PASS_SCORE = 2;

export const SUPPORTED_QUESTION_COUNTS = [LEGACY_QUESTION_COUNT, QUESTION_COUNT] as const;
export type SupportedQuestionCount = (typeof SUPPORTED_QUESTION_COUNTS)[number];

const WISH_ID_PATTERN = /^[A-Za-z0-9_-]{8}$/;

export function isWishId(value: string): boolean {
  return WISH_ID_PATTERN.test(value);
}

export const WISH_LIMITS = {
  name: 30,
  message: 200,
} as const;

export const WISH_EXPIRY_DAYS = 60;
export const WISH_TTL_SECONDS = WISH_EXPIRY_DAYS * 24 * 60 * 60;

/** Centralized pass rule so the threshold is not duplicated across components/APIs. */
export function getPassScore(totalQuestions: number): number {
  if (totalQuestions === LEGACY_QUESTION_COUNT) return LEGACY_PASS_SCORE;
  if (totalQuestions === QUESTION_COUNT) return PASS_SCORE;
  // Safe fallback for any unexpected supported size.
  return Math.ceil(totalQuestions * 0.7);
}

export function isPassingScore(score: number, totalQuestions: number): boolean {
  return score >= getPassScore(totalQuestions);
}

/** Payload accepted by POST /api/wish (creator's exact selections). */
export type WishInput = {
  creatorName: string;
  questionIds: string[];
  /** Index of the creator's own answer in each question's options array. */
  answerIndexes: number[];
  /** Legacy field: older wishes stored a creator-selected message. New wishes do not. */
  message?: string;
  cardDesignId: CardDesignId;
};

/** What is stored in Redis under `wish:<id>`. Answer indexes never leave the server. */
export type WishRecord = WishInput & {
  createdAt: string;
  /** Creator's final Catch 2027 score. Set once when creator completes the challenge game. */
  creatorChallengeScore?: number;
};

const BANGLA_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

export function toBanglaNumber(value: number): string {
  return String(value).replace(/\d/g, (digit) => BANGLA_DIGITS[Number(digit)]);
}

function toBanglaCount(value: number): string {
  return `${toBanglaNumber(value)}টা`;
}

export const MAX_CHALLENGE_SCORE = 5000;

export function isValidChallengeScore(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= MAX_CHALLENGE_SCORE
  );
}

export const WISH_MESSAGES = {
  nameRequired: "তোমার নামটা লেখো।",
  nameTooLong: "নাম ৩০ অক্ষরের বেশি রাখা যাবে না।",
  questionsCount: `ঠিক ${toBanglaCount(QUESTION_COUNT)} প্রশ্ন বাছতে হবে।`,
  questionInvalid: "প্রশ্নগুলো ঠিকমতো বাছা হয়নি।",
  questionDuplicate: "একই প্রশ্ন দুইবার বাছা যাবে না।",
  answersCount: `প্রতিটা প্রশ্নের সঠিক উত্তর বাছতে হবে।`,
  answerInvalid: "সঠিক উত্তরগুলো ঠিকমতো বাছা হয়নি।",
  wishRequired: "একটা উইশ বেছে নাও।",
  messageRequired: "মেসেজের ভেতর কিছু লিখতে হবে না, কিন্তু মেসেজটা ফাঁকা রাখা যাবে না।",
  messageTooLong: "মেসেজ ২০০ অক্ষরের বেশি রাখা যাবে না।",
  cardInvalid: "কার্ডের ডিজাইন ঠিকমতো বাছা হয়নি।",
  invalidBody: "কোনো তথ্য ঠিকমতো পাঠানো হয়নি।",
  boxNotFound: "বাক্সের খোঁজ পাওয়া যায় না। হয়তো মেয়াদ শেষ, নাহলে আবার চেষ্টা করে দেখো।",
  boxUnavailable: "এই মুহূর্তে বাক্সের তথ্য পাওয়া যাচ্ছে না। একটু পরে আবার চেষ্টা করো।",
  answersInvalid: "উত্তরগুলো ঠিকমতো পাঠানো হয়নি। আবার চেষ্টা করো।",
  scoreInvalid: "গেম স্কোরটা ঠিকমতো পাওয়া যায়নি। আবার চেষ্টা করো।",
  challengeUnavailable: "এই চ্যালেঞ্জের স্কোর এখনো তৈরি হয়নি। একটু পরে আবার চেষ্টা করো।",
  challengeAlreadySaved: "এই চ্যালেঞ্জের স্কোর আগেই সেভ হয়ে গেছে।",
} as const;

export type WishErrors = Record<string, string>;

export type WishValidationResult =
  | { ok: true; data: WishInput }
  | { ok: false; errors: WishErrors };

/** Collapses runs of whitespace (including newlines) for single-line fields. */
export function normalizeSingleLine(value: string): string {
  return value.normalize("NFC").replace(/\s+/g, " ").trim();
}

/** Keeps line breaks in the wish message but normalises newlines and trims. */
export function normalizeMessage(value: string): string {
  return value.normalize("NFC").replace(/\r\n?/g, "\n").trim();
}

export function validateName(value: string): string | undefined {
  const name = normalizeSingleLine(value);
  if (!name) return WISH_MESSAGES.nameRequired;
  if (name.length > WISH_LIMITS.name) return WISH_MESSAGES.nameTooLong;
  return undefined;
}

export function validateMessage(value: string): string | undefined {
  const message = normalizeMessage(value);
  if (!message) return WISH_MESSAGES.messageRequired;
  if (message.length > WISH_LIMITS.message) return WISH_MESSAGES.messageTooLong;
  return undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSupportedQuestionCount(value: number): value is SupportedQuestionCount {
  return SUPPORTED_QUESTION_COUNTS.includes(value as SupportedQuestionCount);
}

type ValidateWishOptions = {
  /** Create flow requires the current count; stored legacy records may be shorter. */
  allowedQuestionCounts: readonly number[];
};

function validateWishInputInternal(raw: unknown, options: ValidateWishOptions): WishValidationResult {
  if (!isRecord(raw)) {
    return { ok: false, errors: { form: WISH_MESSAGES.invalidBody } };
  }

  const errors: WishErrors = {};

  const creatorName = normalizeSingleLine(typeof raw.creatorName === "string" ? raw.creatorName : "");
  const nameError = validateName(creatorName);
  if (nameError) errors.creatorName = nameError;

  const rawQuestionIds = raw.questionIds;
  const questionIds: string[] = [];
  const resolvedQuestions: Array<Question | undefined> = [];
  let expectedCount: number | null = null;

  if (!Array.isArray(rawQuestionIds) || !options.allowedQuestionCounts.includes(rawQuestionIds.length)) {
    errors.questionIds = WISH_MESSAGES.questionsCount;
  } else {
    expectedCount = rawQuestionIds.length;
    const seenQuestionIds = new Set<string>();
    rawQuestionIds.forEach((rawId, index) => {
      if (typeof rawId !== "string" || !getQuestionById(rawId)) {
        errors.questionIds = WISH_MESSAGES.questionInvalid;
        return;
      }
      if (seenQuestionIds.has(rawId)) {
        errors.questionIds = WISH_MESSAGES.questionDuplicate;
        return;
      }
      seenQuestionIds.add(rawId);
      questionIds.push(rawId);
      resolvedQuestions[index] = getQuestionById(rawId);
    });
  }

  const rawAnswerIndexes = raw.answerIndexes;
  const answerIndexes: number[] = [];

  if (!Array.isArray(rawAnswerIndexes) || (expectedCount !== null && rawAnswerIndexes.length !== expectedCount)) {
    errors.answerIndexes = WISH_MESSAGES.answersCount;
  } else if (expectedCount === null) {
    // Question count already invalid; skip noisy answer errors.
  } else {
    let answersOk = true;
    rawAnswerIndexes.forEach((rawIndex, index) => {
      if (typeof rawIndex !== "number" || !Number.isInteger(rawIndex) || rawIndex < 0) {
        answersOk = false;
        return;
      }
      const question = resolvedQuestions[index];
      if (question && rawIndex >= question.options.length) {
        answersOk = false;
        return;
      }
      answerIndexes.push(rawIndex);
    });
    if (!answersOk || answerIndexes.length !== expectedCount) {
      errors.answerIndexes = WISH_MESSAGES.answerInvalid;
    }
  }

  // New wishes do not include a creator-selected message. Legacy stored records may have one.
  const rawMessage = raw.message;
  const message = typeof rawMessage === "string" ? normalizeMessage(rawMessage) : undefined;
  if (typeof rawMessage === "string") {
    const messageError = validateMessage(message ?? "");
    if (messageError) errors.message = messageError;
  }

  const rawCardDesignId = raw.cardDesignId;
  const cardDesignId =
    typeof rawCardDesignId === "string" && isCardDesignId(rawCardDesignId)
      ? rawCardDesignId
      : undefined;
  if (!cardDesignId) errors.cardDesignId = WISH_MESSAGES.cardInvalid;

  if (Object.keys(errors).length > 0 || !cardDesignId || expectedCount === null) {
    return { ok: false, errors };
  }

  // Final defensive guard: ensure both arrays are complete and aligned.
  if (
    questionIds.length !== expectedCount ||
    answerIndexes.length !== expectedCount ||
    !isSupportedQuestionCount(expectedCount)
  ) {
    return { ok: false, errors: { form: WISH_MESSAGES.invalidBody } };
  }

  const data: WishInput = { creatorName, questionIds, answerIndexes, cardDesignId };
  if (message !== undefined) data.message = message;

  return {
    ok: true,
    data,
  };
}

/**
 * Validates the untrusted POST /api/wish body against the question and card
 * catalogues. Every question id, answer index (in range for THAT question's
 * options) and card design id must be known. New wishes must use the current
 * question count.
 */
export function validateWishInput(raw: unknown): WishValidationResult {
  return validateWishInputInternal(raw, { allowedQuestionCounts: [QUESTION_COUNT] });
}

export function firstWishError(errors: WishErrors): string {
  return Object.values(errors)[0] ?? WISH_MESSAGES.invalidBody;
}

/** What the friend's browser is allowed to see about a wish: no answers, no message. */
export type PublicQuestion = {
  id: string;
  text: string;
  options: Array<{ emoji: string; label: string }>;
};

export type PublicWish = {
  id: string;
  creatorName: string;
  questions: PublicQuestion[];
  creatorChallengeScore: number | null;
};

export function toPublicWish(id: string, record: WishRecord): PublicWish {
  const questions: PublicQuestion[] = [];
  for (const questionId of record.questionIds) {
    const question = getQuestionById(questionId);
    if (!question) continue;
    // Explicit copy: only public fields, never the creator's answer indexes.
    questions.push({
      id: question.id,
      text: question.text,
      options: question.options.map((option) => ({ emoji: option.emoji, label: option.label })),
    });
  }
  return {
    id,
    creatorName: record.creatorName,
    questions,
    creatorChallengeScore:
      typeof record.creatorChallengeScore === "number" &&
      isValidChallengeScore(record.creatorChallengeScore)
        ? record.creatorChallengeScore
        : null,
  };
}

/** Parses and validates a value read from Redis; returns null for malformed records. */
export function parseStoredWish(value: unknown): WishRecord | null {
  let raw: unknown = value;
  if (typeof raw === "string") {
    try {
      raw = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!isRecord(raw)) return null;

  const createdAt = typeof raw.createdAt === "string" ? raw.createdAt : "";
  if (!createdAt || Number.isNaN(Date.parse(createdAt))) return null;

  // Accept both current and legacy supported quiz sizes so existing share links keep working.
  const result = validateWishInputInternal(raw, { allowedQuestionCounts: SUPPORTED_QUESTION_COUNTS });
  if (!result.ok) return null;

  const record: WishRecord = { ...result.data, createdAt };
  const rawScore = (raw as Record<string, unknown>).creatorChallengeScore;
  if (rawScore !== undefined) {
    if (!isValidChallengeScore(rawScore)) return null;
    record.creatorChallengeScore = rawScore;
  }
  return record;
}

export type AnswerSubmissionResult =
  | { ok: true; answers: number[] }
  | { ok: false; error: string };

/**
 * Validates the friend's submitted option indexes for this wish's questions.
 * Every answer must be an integer inside that question's option count.
 */
export function validateAnswerSubmission(
  raw: unknown,
  questionIds: readonly string[],
): AnswerSubmissionResult {
  const expectedCount = questionIds.length;
  if (!isSupportedQuestionCount(expectedCount)) {
    return { ok: false, error: WISH_MESSAGES.answersInvalid };
  }

  if (!isRecord(raw) || !Array.isArray(raw.answers) || raw.answers.length !== expectedCount) {
    return { ok: false, error: WISH_MESSAGES.answersInvalid };
  }

  const answers: number[] = [];
  for (let index = 0; index < expectedCount; index += 1) {
    const value = raw.answers[index];
    const question = getQuestionById(questionIds[index] ?? "");
    if (
      typeof value !== "number" ||
      !Number.isInteger(value) ||
      value < 0 ||
      !question ||
      value >= question.options.length
    ) {
      return { ok: false, error: WISH_MESSAGES.answersInvalid };
    }
    answers.push(value);
  }

  return { ok: true, answers };
}

export function scoreAnswers(
  record: Pick<WishRecord, "answerIndexes">,
  answers: readonly number[],
): number {
  let score = 0;
  record.answerIndexes.forEach((correctIndex, index) => {
    if (answers[index] === correctIndex) score += 1;
  });
  return score;
}

export function buildShareMessage(url: string): string {
  return `একটা মজার উইশ বক্স! বাক্সটা খুলতে কয়টা ছোট প্রশ্ন: ${url}`;
}

export function buildWhatsAppShareUrl(url: string): string {
  return `https://wa.me/?text=${encodeURIComponent(buildShareMessage(url))}`;
}
