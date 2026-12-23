// Score-based automatic Bangla New Year 2027 wishes.
// The server picks the wish from the final score; the client never selects it.

import { toBanglaNumber } from "@/lib/wish";

export type ScoreWish = {
  readonly id: string;
  readonly score: number;
  readonly total: number;
  readonly title: string;
  readonly message: string;
  readonly emoji: string;
  readonly badge: string;
};

type WishTier = {
  id: string;
  title: string;
  emoji: string;
  badge: string;
  buildMessage: (score: number, total: number) => string;
};

function pct(score: number, total: number): number {
  if (total <= 0) return 0;
  return score / total;
}

const TIERS: readonly WishTier[] = [
  {
    id: "tier-perfect",
    title: "আত্মার বন্ধু!",
    emoji: "💖",
    badge: "আত্মার বন্ধু",
    buildMessage: (score, total) =>
      `${toBanglaNumber(score)}/${toBanglaNumber(total)}! তুমি শুধু আমার বন্ধু না, তুমি আমার জীবনের একটা গুরুত্বপূর্ণ অংশ। নতুন বছরেও আমাদের বন্ধুত্বটা এমনই থাকুক। Happy New Year 2027! ❤️`,
  },
  {
    id: "tier-excellent",
    title: "প্রায় নিজের মানুষ",
    emoji: "🥹",
    badge: "নিজের লোক",
    buildMessage: (score, total) =>
      `${toBanglaNumber(score)}/${toBanglaNumber(total)}! একদম নিজের লোক তুই। আমার মেজাজ, পছন্দ-অপছন্দ অনেক কিছুই তুই জানিস। ২০২৭-এ আমাদের বন্ধুত্বটা আরও শক্ত হোক। Happy New Year 2027!`,
  },
  {
    id: "tier-great",
    title: "কাছের মানুষ",
    emoji: "❤️",
    badge: "কাছের বন্ধু",
    buildMessage: (score, total) =>
      `${toBanglaNumber(score)}/${toBanglaNumber(total)}! তুই আমার কাছের মানুষদের একজন, এটা স্কোরেই বোঝা যাচ্ছে। নতুন বছরে আমাদের আড্ডা, গল্প আর পাগলামি আরও বাড়ুক। Happy New Year 2027!`,
  },
  {
    id: "tier-good",
    title: "ভালো বন্ধু!",
    emoji: "😎",
    badge: "ভালো বন্ধু",
    buildMessage: (score, total) =>
      `${toBanglaNumber(score)}/${toBanglaNumber(total)}! বেশ চিনিস তো আমাকে। ২০২৭-এ তোর হাসি আর সফলতা দুটোই বাড়ুক। Happy New Year 2027!`,
  },
  {
    id: "tier-mid",
    title: "চেষ্টা তো করেছিস!",
    emoji: "☕",
    badge: "চা-আড্ডা বন্ধু",
    buildMessage: (score, total) =>
      `${toBanglaNumber(score)}/${toBanglaNumber(total)}! খারাপ না, কিছু কিছু তো মিলেছেই। নতুন বছরে চা-টা খাওয়ার প্ল্যানটা সিরিয়াসলি করি, বন্ধুত্বটা আপগ্রেড দরকার। Happy New Year 2027!`,
  },
  {
    id: "tier-low",
    title: "মোটামুটি চেনা",
    emoji: "🤭",
    badge: "লোডিং বন্ধু",
    buildMessage: (score, total) =>
      `${toBanglaNumber(score)}/${toBanglaNumber(total)}! আমাদের বন্ধুত্ব এখনো “লোডিং...” অবস্থায় আছে মনে হচ্ছে। ২০২৭-এ আরেকটু আড্ডা বাড়াই, তাহলে পরেরবার তুই ফুল মার্কস পাবি। Happy New Year 2027!`,
  },
  {
    id: "tier-zero",
    title: "বন্ধু নাকি ভুতা!",
    emoji: "👻",
    badge: "ভুয়া বন্ধু",
    buildMessage: (score, total) =>
      `${toBanglaNumber(score)}/${toBanglaNumber(total)}! ভাই, তুই কি সত্যিই আমার বন্ধু, নাকি ভুল করে লিংকটা খুলে ফেলেছিস? 😂 যাই হোক, রাগ করবো না। নতুন বছরে তোর জীবনটা আনন্দে ভরে উঠুক। Happy New Year 2027!`,
  },
];

function pickTier(score: number, total: number): WishTier {
  const ratio = pct(score, total);
  if (ratio >= 1) return TIERS[0];
  if (ratio >= 0.8) return TIERS[1];
  if (ratio >= 0.6) return TIERS[2];
  if (ratio >= 0.45) return TIERS[3];
  if (ratio >= 0.25) return TIERS[4];
  if (ratio > 0) return TIERS[5];
  return TIERS[6];
}

/** Deterministic score -> wish mapping based on score/total ratio. */
export function getWishForScore(score: number, total: number): ScoreWish {
  const safeTotal = Number.isFinite(total) && total > 0 ? Math.round(total) : 1;
  const safeScore = Number.isFinite(score) ? Math.max(0, Math.min(safeTotal, Math.round(score))) : 0;
  const tier = pickTier(safeScore, safeTotal);
  return {
    id: `${tier.id}-${safeScore}-of-${safeTotal}`,
    score: safeScore,
    total: safeTotal,
    title: tier.title,
    message: tier.buildMessage(safeScore, safeTotal),
    emoji: tier.emoji,
    badge: tier.badge,
  };
}
