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
  readonly image?: string;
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
      { emoji: "❤️", label: "লাল", image: "/options/color-red.svg" },
      { emoji: "💙", label: "নীল", image: "/options/color-blue.svg" },
      { emoji: "💚", label: "সবুজ", image: "/options/color-green.svg" },
      { emoji: "💛", label: "হলুদ", image: "/options/color-yellow.svg" },
    ],
  },
  {
    id: "favourite-cartoon",
    category: "preference",
    text: "আমার প্রিয় কার্টুন কোনটা?",
    options: [
      { emoji: "🐱", label: "ডোরেমন", image: "/options/cartoon-doraemon.svg" },
      { emoji: "🐭", label: "টম অ্যান্ড জেরি", image: "/options/cartoon-tom-jerry.svg" },
      { emoji: "😆", label: "শিনচ্যান", image: "/options/cartoon-shinchan.svg" },
      { emoji: "🕷️", label: "স্পাইডারম্যান", image: "/options/cartoon-spiderman.svg" },
    ],
  },
  {
    id: "favourite-flower",
    category: "preference",
    text: "আমার প্রিয় ফুল কোনটা?",
    options: [
      { emoji: "🌹", label: "গোলাপ", image: "/options/flower-rose.svg" },
      { emoji: "🌺", label: "জবা", image: "/options/flower-hibiscus.svg" },
      { emoji: "🪷", label: "শাপলা", image: "/options/flower-waterlily.svg" },
      { emoji: "🌼", label: "রজনীগন্ধা", image: "/options/flower-tuberose.svg" },
    ],
  },
  {
    id: "favourite-music",
    category: "preference",
    text: "আমি কোন ধরনের গান বেশি শুনি?",
    options: [
      { emoji: "🎧", label: "আধুনিক গান", image: "/options/music-modern.svg" },
      { emoji: "🪕", label: "রবীন্দ্রসংগীত", image: "/options/music-rabindra.svg" },
      { emoji: "🎤", label: "হিপ-হপ", image: "/options/music-hiphop.svg" },
      { emoji: "📻", label: "পুরোনো দিনের গান", image: "/options/music-old.svg" },
    ],
  },
  {
    id: "favourite-place",
    category: "preference",
    text: "ঘুরতে যেতে আমার সবচেয়ে পছন্দ কোথায়?",
    options: [
      { emoji: "🏖️", label: "সমুদ্র সৈকত", image: "/options/place-sea.svg" },
      { emoji: "⛰️", label: "পাহাড়", image: "/options/place-mountain.svg" },
      { emoji: "🚣", label: "নদীর ধার", image: "/options/place-river.svg" },
      { emoji: "🏡", label: "গ্রামের বাড়ি", image: "/options/place-village.svg" },
    ],
  },

  // খেলা
  {
    id: "cricket-or-football",
    category: "sports",
    text: "ক্রিকেট না ফুটবল?",
    options: [
      { emoji: "🏏", label: "ক্রিকেট", image: "/options/sport-cricket.svg" },
      { emoji: "⚽", label: "ফুটবল", image: "/options/sport-football.svg" },
    ],
  },
  {
    id: "brazil-or-argentina",
    category: "sports",
    text: "ব্রাজিল না আর্জেন্টিনা?",
    options: [
      { emoji: "🇧🇷", label: "ব্রাজিল", image: "/options/flag-brazil.svg" },
      { emoji: "🇦🇷", label: "আর্জেন্টিনা", image: "/options/flag-argentina.svg" },
    ],
  },
  {
    id: "favourite-player",
    category: "sports",
    text: "আমার প্রিয় খেলোয়াড় কে?",
    options: [
      { emoji: "⚽", label: "মেসি", image: "/options/player-messi.svg" },
      { emoji: "👑", label: "রোনালদো", image: "/options/player-ronaldo.svg" },
      { emoji: "⚡", label: "নেমার", image: "/options/player-neymar.svg" },
      { emoji: "🏏", label: "সাকিব আল হাসান", image: "/options/player-shakib.svg" },
    ],
  },
  {
    id: "favourite-video-game",
    category: "sports",
    text: "আমার প্রিয় ভিডিও গেম কোনটা?",
    options: [
      { emoji: "🎯", label: "ফ্রি ফায়ার", image: "/options/game-freefire.svg" },
      { emoji: "🪖", label: "পাবজি", image: "/options/game-pubg.svg" },
      { emoji: "⛏️", label: "মাইনক্রাফট", image: "/options/game-minecraft.svg" },
      { emoji: "🍬", label: "ক্যান্ডি ক্রাশ", image: "/options/game-candycrush.svg" },
    ],
  },
  {
    id: "favourite-club",
    category: "sports",
    text: "আমি কোন ফুটবল ক্লাবের সমর্থক?",
    options: [
      { emoji: "👑", label: "রিয়াল মাদ্রিদ", image: "/options/club-real.svg" },
      { emoji: "🔴", label: "বার্সেলোনা", image: "/options/club-barca.svg" },
      { emoji: "😈", label: "ম্যানচেস্টার ইউনাইটেড", image: "/options/club-manutd.svg" },
      { emoji: "🐦", label: "লিভারপুল", image: "/options/club-liverpool.svg" },
    ],
  },

  // খাবার
  {
    id: "tea-or-coffee",
    category: "food",
    text: "চা না কফি?",
    options: [
      { emoji: "🍵", label: "চা", image: "/options/food-tea.svg" },
      { emoji: "☕", label: "কফি", image: "/options/food-coffee.svg" },
    ],
  },
  {
    id: "favourite-food",
    category: "food",
    text: "আমার প্রিয় খাবার কোনটা?",
    options: [
      { emoji: "🍛", label: "বিরিয়ানি", image: "/options/food-biryani.svg" },
      { emoji: "🥣", label: "ফুচকা", image: "/options/food-fuchka.svg" },
      { emoji: "🍕", label: "পিজ্জা", image: "/options/food-pizza.svg" },
      { emoji: "🍚", label: "খিচুড়ি", image: "/options/food-khichuri.svg" },
    ],
  },
  {
    id: "favourite-sweet",
    category: "food",
    text: "আমার প্রিয় মিষ্টি কোনটা?",
    options: [
      { emoji: "🍮", label: "রসগোল্লা", image: "/options/sweet-rasgolla.svg" },
      { emoji: "🍥", label: "সন্দেশ", image: "/options/sweet-sandesh.svg" },
      { emoji: "🥣", label: "পায়েস", image: "/options/sweet-payesh.svg" },
      { emoji: "🍩", label: "চমচম", image: "/options/sweet-chomchom.svg" },
    ],
  },
  {
    id: "favourite-fruit",
    category: "food",
    text: "আমার প্রিয় ফল কোনটা?",
    options: [
      { emoji: "🥭", label: "আম", image: "/options/fruit-mango.svg" },
      { emoji: "🍈", label: "কাঁঠাল", image: "/options/fruit-jackfruit.svg" },
      { emoji: "🍒", label: "লিচু", image: "/options/fruit-lichi.svg" },
      { emoji: "🍌", label: "কলা", image: "/options/fruit-banana.svg" },
    ],
  },
  {
    id: "favourite-drink",
    category: "food",
    text: "গরমের দিনে আমার প্রিয় পানীয় কোনটা?",
    options: [
      { emoji: "🥛", label: "লাচ্ছি", image: "/options/drink-lassi.svg" },
      { emoji: "🍋", label: "লেবুর শরবত", image: "/options/drink-lemonade.svg" },
      { emoji: "🥤", label: "বোরহানি", image: "/options/drink-borhani.svg" },
      { emoji: "🥥", label: "ডাবের পানি", image: "/options/drink-coconut.svg" },
    ],
  },

  // ব্যক্তিগত
  {
    id: "birth-month",
    category: "personal",
    text: "আমার জন্ম মাস কোনটা?",
    options: [
      { emoji: "❄️", label: "জানুয়ারি", image: "/options/month-jan.svg" },
      { emoji: "🌸", label: "ফেব্রুয়ারি", image: "/options/month-feb.svg" },
      { emoji: "🌼", label: "মার্চ", image: "/options/month-mar.svg" },
      { emoji: "☀️", label: "এপ্রিল", image: "/options/month-apr.svg" },
      { emoji: "🌻", label: "মে", image: "/options/month-may.svg" },
      { emoji: "🥭", label: "জুন", image: "/options/month-jun.svg" },
      { emoji: "🌧️", label: "জুলাই", image: "/options/month-jul.svg" },
      { emoji: "🪁", label: "আগস্ট", image: "/options/month-aug.svg" },
      { emoji: "🍃", label: "সেপ্টেম্বর", image: "/options/month-sep.svg" },
      { emoji: "🍂", label: "অক্টোবর", image: "/options/month-oct.svg" },
      { emoji: "🌫️", label: "নভেম্বর", image: "/options/month-nov.svg" },
      { emoji: "🎄", label: "ডিসেম্বর", image: "/options/month-dec.svg" },
    ],
  },
  {
    id: "favourite-festival",
    category: "personal",
    text: "আমার প্রিয় উৎসব কোনটা?",
    options: [
      { emoji: "🌙", label: "ঈদ", image: "/options/festival-eid.svg" },
      { emoji: "🪔", label: "দুর্গাপূজা", image: "/options/festival-puja.svg" },
      { emoji: "🎊", label: "পহেলা বৈশাখ", image: "/options/festival-pohela.svg" },
      { emoji: "🎄", label: "বড়দিন", image: "/options/festival-xmas.svg" },
    ],
  },
  {
    id: "morning-or-night",
    category: "personal",
    text: "আমি সকালের মানুষ না রাতের মানুষ?",
    options: [
      { emoji: "🌅", label: "সকালের মানুষ", image: "/options/time-morning.svg" },
      { emoji: "🌙", label: "রাতের মানুষ", image: "/options/time-night.svg" },
    ],
  },
  {
    id: "favourite-season",
    category: "personal",
    text: "আমার প্রিয় ঋতু কোনটা?",
    options: [
      { emoji: "☀️", label: "গ্রীষ্ম", image: "/options/season-summer.svg" },
      { emoji: "🌧️", label: "বর্ষা", image: "/options/season-rain.svg" },
      { emoji: "🍂", label: "শরৎ", image: "/options/season-autumn.svg" },
      { emoji: "❄️", label: "শীত", image: "/options/season-winter.svg" },
    ],
  },
  {
    id: "holiday-spot",
    category: "personal",
    text: "ছুটির দিনে আমাকে কোথায় খুঁজে পাবে?",
    options: [
      { emoji: "🏠", label: "বাড়িতেই", image: "/options/spot-home.svg" },
      { emoji: "🚌", label: "ঘুরতে বাইরে", image: "/options/spot-travel.svg" },
      { emoji: "🏡", label: "বন্ধুর বাড়িতে", image: "/options/spot-friend.svg" },
      { emoji: "☕", label: "চায়ের দোকানে", image: "/options/spot-tea.svg" },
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

/** Public shape for a question option, including optional image. */
export type PublicQuestionOption = { emoji: string; label: string; image?: string };

/** Build the public option list for a question, appending a creator custom option when present. */
export function buildPublicOptions(
  question: Question,
  customLabel?: string,
): PublicQuestionOption[] {
  const base = question.options.map((option) => ({
    emoji: option.emoji,
    label: option.label,
    ...(option.image ? { image: option.image } : {}),
  }));
  if (customLabel) {
    base.push({ emoji: "✨", label: customLabel, image: "/options/generic-custom.svg" });
  }
  return base;
}
