// Shared wish helpers and server-side validation. Safe to import on client and server.

import { isCardDesignId, type CardDesignId } from "@/lib/cards";
import {
  QUESTIONS,
  buildPublicOptions,
  getQuestionById,
  type Question,
  type PublicQuestionOption,
} from "@/lib/questions";

/** New wishes require exactly this many questions. */
export const QUESTION_COUNT = 10;
export const MIN_QUESTION_COUNT = QUESTION_COUNT;
export const MAX_QUESTION_COUNT = QUESTION_COUNT;

/** Legacy wishes created before the 10-question upgrade remain playable. */
export const LEGACY_QUESTION_COUNT = 3;

export const SUPPORTED_QUESTION_COUNTS = [LEGACY_QUESTION_COUNT, QUESTION_COUNT] as const;

const WISH_ID_PATTERN = /^[A-Za-z0-9_-]{8}$/;

export function isWishId(value: string): boolean {
  return WISH_ID_PATTERN.test(value);
}

export const WISH_LIMITS = {
  name: 30,
  message: 200,
  customOption: 40,
} as const;

export const WISH_EXPIRY_DAYS = 60;
export const WISH_TTL_SECONDS = WISH_EXPIRY_DAYS * 24 * 60 * 60;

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

/** A creator-added custom option for a specific question. */
export type CustomOption = {
  questionId: string;
  label: string;
};

/** Payload accepted by POST /api/wish (creator's exact selections). */
export type WishInput = {
  creatorName: string;
  questionIds: string[];
  /** Index of the creator's own answer in each question's options array (including custom option when present). */
  answerIndexes: number[];
  /** Optional creator-added custom options, one per question at most. */
  customOptions?: CustomOption[];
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

export const WISH_MESSAGES = {
  nameRequired: "তোমার নামটা লেখো।",
  nameTooLong: "নাম ৩০ অক্ষরের বেশি রাখা যাবে না।",
  questionsCount: `ঠিক ${toBanglaCount(QUESTION_COUNT)}টা প্রশ্ন বাছতে হবে।`,
  questionsTooMany: `ঠিক ${toBanglaCount(QUESTION_COUNT)}টা প্রশ্ন বাছতে হবে।`,
  questionInvalid: "প্রশ্নগুলো ঠিকমতো বাছা হয়নি।",
  questionDuplicate: "একই প্রশ্ন দুইবার বাছা যাবে না।",
  answersCount: "প্রতিটা প্রশ্নের সঠিক উত্তর বাছতে হবে।",
  answerInvalid: "সঠিক উত্তরগুলো ঠিকমতো বাছা হয়নি।",
  customOptionInvalid: "নিজের অপশনটা ঠিকমতো লেখা হয়নি।",
  customOptionTooLong: `নিজের অপশন ${toBanglaCount(WISH_LIMITS.customOption)} অক্ষরের বেশি রাখা যাবে না।`,
  customOptionDuplicate: "এই অপশনটা আগেই আছে।",
  wishRequired: "একটা উইশ বেছে নাও।",
  messageRequired: "মেসেজের ভেতর কিছু লিখতে হবে না, কিন্তু মেসেজটা ফাঁকা রাখা যাবে না।",
  messageTooLong: "মেসেজ ২০০ অক্ষরের বেশি রাখা যাবে না।",
  cardInvalid: "কার্ডের ডিজাইন ঠিকমতো বাছা হয়নি।",
  invalidBody: "কোনো তথ্য ঠিকমতো পাঠানো হয়নি।",
  boxNotFound: "বাক্সের খোঁজ পাওয়া যায় না। হয়তো মেয়াদ শেষ, নাহলে আবার চেষ্টা করে দেখো।",
  boxUnavailable: "এই মুহূর্তে বাক্সের তথ্য পাওয়া যাচ্ছে না। একটু পরে আবার চেষ্টা করো।",
  answersInvalid: "উত্তরগুলো ঠিকমতো পাঠানো হয়নি। আবার চেষ্টা করো।",
  scoreInvalid: "গেম স্কোরটা ঠিকমতো পাওয়া যায়নি। আবার চেষ্টা করো।",
  challengeUnavailable: "এই চ্যালেঞ্জের স্কোর এখনো তৈরি হয়নি। একটু পরে এসে আবার দেখো।",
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

function normalizeForCompare(value: string): string {
  return normalizeSingleLine(value).toLocaleLowerCase("bn");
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

function isSupportedQuestionCount(value: number): boolean {
  return Number.isInteger(value) && value >= 1 && value <= MAX_QUESTION_COUNT;
}

function validateCustomOptions(
  raw: unknown,
  questionIds: readonly string[],
  resolvedQuestions: readonly (Question | undefined)[],
): { customOptions?: CustomOption[]; customByQuestionId: Map<string, string>; error?: string } {
  const customByQuestionId = new Map<string, string>();
  if (raw === undefined) return { customByQuestionId };
  if (!Array.isArray(raw)) return { customByQuestionId, error: WISH_MESSAGES.customOptionInvalid };

  const allowed = new Set(questionIds);
  const seenQuestions = new Set<string>();
  const customOptions: CustomOption[] = [];

  for (const item of raw) {
    if (!isRecord(item)) return { customByQuestionId, error: WISH_MESSAGES.customOptionInvalid };
    const questionId = typeof item.questionId === "string" ? item.questionId : "";
    const label = normalizeSingleLine(typeof item.label === "string" ? item.label : "");
    if (!questionId || !allowed.has(questionId)) {
      return { customByQuestionId, error: WISH_MESSAGES.customOptionInvalid };
    }
    if (seenQuestions.has(questionId)) {
      return { customByQuestionId, error: WISH_MESSAGES.customOptionInvalid };
    }
    if (!label) return { customByQuestionId, error: WISH_MESSAGES.customOptionInvalid };
    if (label.length > WISH_LIMITS.customOption) {
      return { customByQuestionId, error: WISH_MESSAGES.customOptionTooLong };
    }
    const question = resolvedQuestions[questionIds.indexOf(questionId)] ?? getQuestionById(questionId);
    if (!question) return { customByQuestionId, error: WISH_MESSAGES.customOptionInvalid };
    const normalized = normalizeForCompare(label);
    const duplicate = question.options.some((option) => normalizeForCompare(option.label) === normalized);
    if (duplicate) return { customByQuestionId, error: WISH_MESSAGES.customOptionDuplicate };

    seenQuestions.add(questionId);
    customByQuestionId.set(questionId, label);
    customOptions.push({ questionId, label });
  }

  return { customOptions: customOptions.length > 0 ? customOptions : undefined, customByQuestionId };
}

type ValidateWishOptions = {
  /** Create flow requires minimum count; stored legacy records may be shorter. */
  minQuestionCount: number;
  allowAnySupportedCount?: boolean;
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

  const countOk =
    Array.isArray(rawQuestionIds) &&
    isSupportedQuestionCount(rawQuestionIds.length) &&
    (options.allowAnySupportedCount || rawQuestionIds.length === options.minQuestionCount);

  if (!countOk) {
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

  const customResult = validateCustomOptions(raw.customOptions, questionIds, resolvedQuestions);
  if (customResult.error) {
    errors.customOptions = customResult.error;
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
      if (!question) {
        answersOk = false;
        return;
      }
      const customLabel = customResult.customByQuestionId.get(question.id);
      const maxIndex = question.options.length + (customLabel ? 1 : 0) - 1;
      if (rawIndex > maxIndex) {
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
  if (questionIds.length !== expectedCount || answerIndexes.length !== expectedCount) {
    return { ok: false, errors: { form: WISH_MESSAGES.invalidBody } };
  }

  const data: WishInput = { creatorName, questionIds, answerIndexes, cardDesignId };
  if (customResult.customOptions) data.customOptions = customResult.customOptions;
  if (message !== undefined) data.message = message;

  return { ok: true, data };
}

/**
 * Validates the untrusted POST /api/wish body against the question and card
 * catalogues. Every question id, answer index (in range for THAT question's
 * options including any custom option) and card design id must be known.
 */
export function validateWishInput(raw: unknown): WishValidationResult {
  return validateWishInputInternal(raw, { minQuestionCount: QUESTION_COUNT });
}

export function firstWishError(errors: WishErrors): string {
  return Object.values(errors)[0] ?? WISH_MESSAGES.invalidBody;
}

/** What the friend's browser is allowed to see about a wish: no answers, no message. */
export type PublicQuestion = {
  id: string;
  text: string;
  options: PublicQuestionOption[];
};

export type PublicWish = {
  id: string;
  creatorName: string;
  questions: PublicQuestion[];
  creatorChallengeScore: number | null;
};

export function getCustomOptionLabel(
  record: Pick<WishRecord, "customOptions">,
  questionId: string,
): string | undefined {
  return record.customOptions?.find((item) => item.questionId === questionId)?.label;
}

export function getOptionCountForRecordQuestion(
  record: Pick<WishRecord, "customOptions">,
  question: Question,
): number {
  return question.options.length + (getCustomOptionLabel(record, question.id) ? 1 : 0);
}

export function toPublicWish(id: string, record: WishRecord): PublicWish {
  const questions: PublicQuestion[] = [];
  for (const questionId of record.questionIds) {
    const question = getQuestionById(questionId);
    if (!question) continue;
    const customLabel = getCustomOptionLabel(record, questionId);
    questions.push({
      id: question.id,
      text: question.text,
      options: buildPublicOptions(question, customLabel),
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

  // Accept legacy and current fixed-size quizzes so existing share links keep working.
  const result = validateWishInputInternal(raw, { minQuestionCount: 1, allowAnySupportedCount: true });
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
 * Every answer must be an integer inside that question's option count (including custom option).
 */
export function validateAnswerSubmission(
  raw: unknown,
  record: Pick<WishRecord, "questionIds" | "customOptions">,
): AnswerSubmissionResult {
  const expectedCount = record.questionIds.length;
  if (!isSupportedQuestionCount(expectedCount)) {
    return { ok: false, error: WISH_MESSAGES.answersInvalid };
  }

  if (!isRecord(raw) || !Array.isArray(raw.answers) || raw.answers.length !== expectedCount) {
    return { ok: false, error: WISH_MESSAGES.answersInvalid };
  }

  const answers: number[] = [];
  for (let index = 0; index < expectedCount; index += 1) {
    const value = raw.answers[index];
    const question = getQuestionById(record.questionIds[index] ?? "");
    const optionCount = question ? getOptionCountForRecordQuestion(record, question) : 0;
    if (
      typeof value !== "number" ||
      !Number.isInteger(value) ||
      value < 0 ||
      !question ||
      value >= optionCount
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

export type AnswerReviewItem = {
  questionId: string;
  questionText: string;
  options: PublicQuestionOption[];
  friendAnswerIndex: number;
  correctAnswerIndex: number;
  isCorrect: boolean;
};

export function buildAnswerReview(
  record: Pick<WishRecord, "questionIds" | "answerIndexes" | "customOptions">,
  friendAnswers: readonly number[],
): AnswerReviewItem[] {
  const review: AnswerReviewItem[] = [];
  for (let index = 0; index < record.questionIds.length; index += 1) {
    const questionId = record.questionIds[index];
    const question = getQuestionById(questionId);
    if (!question) continue;
    const customLabel = getCustomOptionLabel(record, questionId);
    const correctAnswerIndex = record.answerIndexes[index] ?? -1;
    const friendAnswerIndex = friendAnswers[index] ?? -1;
    review.push({
      questionId,
      questionText: question.text,
      options: buildPublicOptions(question, customLabel),
      friendAnswerIndex,
      correctAnswerIndex,
      isCorrect: friendAnswerIndex === correctAnswerIndex,
    });
  }
  return review;
}

export function buildShareMessage(url: string): string {
  return `একটা মজার উইশ বক্স! বাক্সটা খুলতে কয়টা ছোট প্রশ্ন: ${url}`;
}

export function buildWhatsAppShareUrl(url: string): string {
  return `https://wa.me/?text=${encodeURIComponent(buildShareMessage(url))}`;
}
