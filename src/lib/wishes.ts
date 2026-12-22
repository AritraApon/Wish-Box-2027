// Score-based automatic Bangla New Year 2027 wishes (0-10).
// The server picks the wish from the final score; the client never selects it.

export type ScoreWish = {
  readonly id: string;
  readonly score: number;
  readonly title: string;
  readonly message: string;
  readonly emoji: string;
  readonly badge: string;
};

export const SCORE_WISHES: readonly ScoreWish[] = [
  {
    id: "score-0",
    score: 0,
    title: "বন্ধু নাকি ভুতা!",
    message:
      "০/১০! ভাই, তুই কি সত্যিই আমার বন্ধু, নাকি ভুল করে লিংকটা খুলে ফেলেছিস? 😂 যাই হোক, রাগ করবো না। নতুন বছরে তোর জীবনটা আনন্দে ভরে উঠুক। Happy New Year 2027!",
    emoji: "👻",
    badge: "ভুয়া বন্ধু",
  },
  {
    id: "score-1",
    score: 1,
    title: "চেনা চেনা লাগে...",
    message:
      "১টা ঠিক করেছিস! মানে নামটা চিনিস, বাকিটা আন্দাজে মারছিস তাই না? 😅 নতুন বছরে একটু খবর রাখিস আমার, তারপর দেখবি স্কোরও বাড়বে। Happy New Year 2027!",
    emoji: "🤨",
    badge: "কাচা বন্ধু",
  },
  {
    id: "score-2",
    score: 2,
    title: "দূর থেকে বন্ধু",
    message:
      "২/১০! তুই মনে হয় সেই বন্ধু যে শুধু স্টোরি দেখে লাভ দেয়, কিন্তু খবর নেয় না। 😜 তবুও দোস্ত, ২০২৭-এ তোর সব স্বপ্ন সত্যি হোক। Happy New Year 2027!",
    emoji: "😜",
    badge: "স্টোরি বন্ধু",
  },
  {
    id: "score-3",
    score: 3,
    title: "মোটামুটি চেনা",
    message:
      "৩টা মিলেছে! আমাদের বন্ধুত্ব এখনো \"লোডিং...\" অবস্থায় আছে মনে হচ্ছে। 🤭 ২০২৭-এ আরেকটু আড্ডা বাড়াই, তাহলে পরেরবার তুই ফুল মার্কস পাবি। Happy New Year 2027!",
    emoji: "🤭",
    badge: "লোডিং বন্ধু",
  },
  {
    id: "score-4",
    score: 4,
    title: "চেষ্টা তো করেছিস!",
    message:
      "৪/১০! খারাপ না, অন্তত আমার নামটা ভুল করিসনি। 😄 নতুন বছরে চা-টা খাওয়ার প্ল্যানটা সিরিয়াসলি করি, বন্ধুত্বটা আপগ্রেড দরকার। Happy New Year 2027!",
    emoji: "☕",
    badge: "চা-আড্ডা বন্ধু",
  },
  {
    id: "score-5",
    score: 5,
    title: "অর্ধেক বন্ধু, অর্ধেক গ্যাপ",
    message:
      "৫টা ঠিক করেছিস! অর্ধেক বন্ধুত্ব তো আছেই, বাকি অর্ধেকটা ২০২৭-এ আড্ডা আর মজায় পূর্ণ করে নিবি। Happy New Year 2027!",
    emoji: "🤝",
    badge: "অর্ধেক বন্ধু",
  },
  {
    id: "score-6",
    score: 6,
    title: "ভালো বন্ধু!",
    message:
      "৬/১০! বেশ চিনিস তো আমাকে। কলেজের বন্ধু না হলে অন্তত ক্লাসের পাশের বেঞ্চের বন্ধু টাইপ তো বটেই। 😎 ২০২৭-এ তোর হাসি আর সফলতা দুটোই বাড়ুক। Happy New Year 2027!",
    emoji: "😎",
    badge: "ক্লাসমেট বন্ধু",
  },
  {
    id: "score-7",
    score: 7,
    title: "কাছের মানুষ",
    message:
      "৭/১০! তুই আমার কাছের মানুষদের একজন, এটা স্কোরেই বোঝা যাচ্ছে। ❤️ নতুন বছরে আমাদের আড্ডা, গল্প আর পাগলামি আরও বাড়ুক। Happy New Year 2027!",
    emoji: "❤️",
    badge: "কাছের বন্ধু",
  },
  {
    id: "score-8",
    score: 8,
    title: "বেস্ট বাডি!",
    message:
      "৮/১০! তুই তো সত্যিকারের বেস্ট বাডি! আমার অনেক গল্পের সঙ্গী তুই। 🫂 ২০২৭-এও পাশাপাশিই থাকবি, এইটাই চাই। Happy New Year 2027!",
    emoji: "🫂",
    badge: "বেস্ট বাডি",
  },
  {
    id: "score-9",
    score: 9,
    title: "প্রায় নিজের মানুষ",
    message:
      "৯/১০! একদম নিজের লোক তুই। আমার মেজাজ, পছন্দ-অপছন্দ সবই প্রায় মুখস্থ। 🥹 ২০২৭-এ আমাদের বন্ধুত্বটা আরও শক্ত হোক। Happy New Year 2027!",
    emoji: "🥹",
    badge: "নিজের লোক",
  },
  {
    id: "score-10",
    score: 10,
    title: "আত্মার বন্ধু!",
    message:
      "১০-এ ১০! তুই শুধু আমার বন্ধু না, তুই আমার জীবনের একটা গুরুত্বপূর্ণ অংশ। নতুন বছরেও আমাদের বন্ধুত্বটা এমনই থাকুক। Happy New Year 2027! ❤️",
    emoji: "💖",
    badge: "আত্মার বন্ধু",
  },
] as const;

const WISH_BY_SCORE = new Map<number, ScoreWish>(SCORE_WISHES.map((wish) => [wish.score, wish]));

/** Deterministic score -> wish mapping. Clamps unexpected values to 0-10. */
export function getWishForScore(score: number): ScoreWish {
  const safe = Number.isFinite(score) ? Math.max(0, Math.min(10, Math.round(score))) : 0;
  return WISH_BY_SCORE.get(safe) ?? SCORE_WISHES[0];
}

export function getScoreWishById(id: string): ScoreWish | undefined {
  return SCORE_WISHES.find((wish) => wish.id === id);
}
