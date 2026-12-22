// Ready-made creator questions. Questions and options are identified by stable ids
// so the server can validate a wish and the reveal flow can rebuild the quiz.

export const QUESTION_CATEGORIES = [
  { id: "preference", label: "পছন্দ", emoji: "💜" },
  { id: "sports", label: "খেলা", emoji: "⚽" },
  { id: "food", label: "খাবার", emoji: "🍛" },
  { id: "personal", label: "ব্যক্তিগত", emoji: "🌙" },
] as const;

export type QuestionCategoryId = (typeof QUESTION_CATEGORIES)[number]["id"];

export type QuestionOption = {
  readonly emoji: string;
  readonly label: string;
};

export type Question = {
  readonly id: string;
  readonly category: QuestionCategoryId;
  readonly text: string;
  readonly options: readonly QuestionOption[];
};

/** One question picked by the creator, in selection order (quiz order). */
export type QuestionAnswer = {
  readonly questionId: string;
  readonly answerIndex: number;
};

export const QUESTIONS: readonly Question[] = [
  // পছন্দ
  {
    id: "favourite-colour",
    category: "preference",
    text: "আমার প্রিয় রং কোনটা?",
    options: [
      { emoji: "❤️", label: "লাল" },
      { emoji: "💙", label: "নীল" },
      { emoji: "💚", label: "সবুজ" },
      { emoji: "💛", label: "হলুদ" },
    ],
  },
  {
    id: "favourite-cartoon",
    category: "preference",
    text: "আমার প্রিয় কার্টুন কোনটা?",
    options: [
      { emoji: "🐱", label: "ডোরেমন" },
      { emoji: "🐭", label: "টম অ্যান্ড জেরি" },
      { emoji: "😆", label: "শিনচ্যান" },
      { emoji: "🕷️", label: "স্পাইডারম্যান" },
    ],
  },
  {
    id: "favourite-flower",
    category: "preference",
    text: "আমার প্রিয় ফুল কোনটা?",
    options: [
      { emoji: "🌹", label: "গোলাপ" },
      { emoji: "🌺", label: "জবা" },
      { emoji: "🪷", label: "শাপলা" },
      { emoji: "🌼", label: "রজনীগন্ধা" },
    ],
  },
  {
    id: "favourite-music",
    category: "preference",
    text: "আমি কোন ধরনের গান বেশি শুনি?",
    options: [
      { emoji: "🎧", label: "আধুনিক গান" },
      { emoji: "🪕", label: "রবীন্দ্রসংগীত" },
      { emoji: "🎤", label: "হিপ-হপ" },
      { emoji: "📻", label: "পুরোনো দিনের গান" },
    ],
  },
  {
    id: "favourite-place",
    category: "preference",
    text: "ঘুরতে যেতে আমার সবচেয়ে পছন্দ কোথায়?",
    options: [
      { emoji: "🏖️", label: "সমুদ্র সৈকত" },
      { emoji: "⛰️", label: "পাহাড়" },
      { emoji: "🚣", label: "নদীর ধার" },
      { emoji: "🏡", label: "গ্রামের বাড়ি" },
    ],
  },

  // খেলা
  {
    id: "cricket-or-football",
    category: "sports",
    text: "ক্রিকেট না ফুটবল?",
    options: [
      { emoji: "🏏", label: "ক্রিকেট" },
      { emoji: "⚽", label: "ফুটবল" },
    ],
  },
  {
    id: "brazil-or-argentina",
    category: "sports",
    text: "ব্রাজিল না আর্জেন্টিনা?",
    options: [
      { emoji: "🇧🇷", label: "ব্রাজিল" },
      { emoji: "🇦🇷", label: "আর্জেন্টিনা" },
    ],
  },
  {
    id: "favourite-player",
    category: "sports",
    text: "আমার প্রিয় খেলোয়াড় কে?",
    options: [
      { emoji: "⚽", label: "মেসি" },
      { emoji: "👑", label: "রোনালদো" },
      { emoji: "⚡", label: "নেমার" },
      { emoji: "🏏", label: "সাকিব আল হাসান" },
    ],
  },
  {
    id: "favourite-video-game",
    category: "sports",
    text: "আমার প্রিয় ভিডিও গেম কোনটা?",
    options: [
      { emoji: "🎯", label: "ফ্রি ফায়ার" },
      { emoji: "🪖", label: "পাবজি" },
      { emoji: "⛏️", label: "মাইনক্রাফট" },
      { emoji: "🍬", label: "ক্যান্ডি ক্রাশ" },
    ],
  },
  {
    id: "favourite-club",
    category: "sports",
    text: "আমি কোন ফুটবল ক্লাবের সমর্থক?",
    options: [
      { emoji: "👑", label: "রিয়াল মাদ্রিদ" },
      { emoji: "🔴", label: "বার্সেলোনা" },
      { emoji: "😈", label: "ম্যানচেস্টার ইউনাইটেড" },
      { emoji: "🐦", label: "লিভারপুল" },
    ],
  },

  // খাবার
  {
    id: "tea-or-coffee",
    category: "food",
    text: "চা না কফি?",
    options: [
      { emoji: "🍵", label: "চা" },
      { emoji: "☕", label: "কফি" },
    ],
  },
  {
    id: "favourite-food",
    category: "food",
    text: "আমার প্রিয় খাবার কোনটা?",
    options: [
      { emoji: "🍛", label: "বিরিয়ানি" },
      { emoji: "🥣", label: "ফুচকা" },
      { emoji: "🍕", label: "পিজ্জা" },
      { emoji: "🍚", label: "খিচুড়ি" },
    ],
  },
  {
    id: "favourite-sweet",
    category: "food",
    text: "আমার প্রিয় মিষ্টি কোনটা?",
    options: [
      { emoji: "🍮", label: "রসগোল্লা" },
      { emoji: "🍥", label: "সন্দেশ" },
      { emoji: "🥣", label: "পায়েস" },
      { emoji: "🍩", label: "চমচম" },
    ],
  },
  {
    id: "favourite-fruit",
    category: "food",
    text: "আমার প্রিয় ফল কোনটা?",
    options: [
      { emoji: "🥭", label: "আম" },
      { emoji: "🍈", label: "কাঁঠাল" },
      { emoji: "🍒", label: "লিচু" },
      { emoji: "🍌", label: "কলা" },
    ],
  },
  {
    id: "favourite-drink",
    category: "food",
    text: "গরমের দিনে আমার প্রিয় পানীয় কোনটা?",
    options: [
      { emoji: "🥛", label: "লাচ্ছি" },
      { emoji: "🍋", label: "লেবুর শরবত" },
      { emoji: "🥤", label: "বোরহানি" },
      { emoji: "🥥", label: "ডাবের পানি" },
    ],
  },

  // ব্যক্তিগত
  {
    id: "birth-month",
    category: "personal",
    text: "আমার জন্ম মাস কোনটা?",
    options: [
      { emoji: "❄️", label: "জানুয়ারি" },
      { emoji: "🌸", label: "ফেব্রুয়ারি" },
      { emoji: "🌼", label: "মার্চ" },
      { emoji: "☀️", label: "এপ্রিল" },
      { emoji: "🌻", label: "মে" },
      { emoji: "🥭", label: "জুন" },
      { emoji: "🌧️", label: "জুলাই" },
      { emoji: "🪁", label: "আগস্ট" },
      { emoji: "🍃", label: "সেপ্টেম্বর" },
      { emoji: "🍂", label: "অক্টোবর" },
      { emoji: "🌫️", label: "নভেম্বর" },
      { emoji: "🎄", label: "ডিসেম্বর" },
    ],
  },
  {
    id: "favourite-festival",
    category: "personal",
    text: "আমার প্রিয় উৎসব কোনটা?",
    options: [
      { emoji: "🌙", label: "ঈদ" },
      { emoji: "🪔", label: "দুর্গাপূজা" },
      { emoji: "🎊", label: "পহেলা বৈশাখ" },
      { emoji: "🎄", label: "বড়দিন" },
    ],
  },
  {
    id: "morning-or-night",
    category: "personal",
    text: "আমি সকালের মানুষ না রাতের মানুষ?",
    options: [
      { emoji: "🌅", label: "সকালের মানুষ" },
      { emoji: "🌙", label: "রাতের মানুষ" },
    ],
  },
  {
    id: "favourite-season",
    category: "personal",
    text: "আমার প্রিয় ঋতু কোনটা?",
    options: [
      { emoji: "☀️", label: "গ্রীষ্ম" },
      { emoji: "🌧️", label: "বর্ষা" },
      { emoji: "🍂", label: "শরৎ" },
      { emoji: "❄️", label: "শীত" },
    ],
  },
  {
    id: "holiday-spot",
    category: "personal",
    text: "ছুটির দিনে আমাকে কোথায় খুঁজে পাবে?",
    options: [
      { emoji: "🏠", label: "বাড়িতেই" },
      { emoji: "🚌", label: "ঘুরতে বাইরে" },
      { emoji: "🏡", label: "বন্ধুর বাড়িতে" },
      { emoji: "☕", label: "চায়ের দোকানে" },
    ],
  },
];

const QUESTION_BY_ID = new Map<string, Question>(QUESTIONS.map((question) => [question.id, question]));

export function getQuestionById(id: string): Question | undefined {
  return QUESTION_BY_ID.get(id);
}

export function isQuestionId(id: string): boolean {
  return QUESTION_BY_ID.has(id);
}

export function getQuestionsByCategory(category: QuestionCategoryId): readonly Question[] {
  return QUESTIONS.filter((question) => question.category === category);
}
