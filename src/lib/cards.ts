// The three reveal-card designs. The saved wish stores the design id, and
// <RevealCard> renders the matching design from this catalogue.

export const CARD_DESIGNS = [
  {
    id: "lantern-glow",
    name: "লণ্ঠনের আলো",
    description: "উষ্ণ মেরিগোল্ড আলো আর আকাশ-লণ্ঠনের ছোঁয়া",
  },
  {
    id: "rickshaw-art",
    name: "রিকশা আর্ট",
    description: "রানী পিঙ্ক, টিল আর মেরিগোল্ডের রঙিন নকশা",
  },
  {
    id: "star-night",
    name: "তারার আকাশ",
    description: "শান্ত নীল রাতে জ্বলজ্বল তারা আর টিলের ঝিলিক",
  },
] as const;

export type CardDesignId = (typeof CARD_DESIGNS)[number]["id"];

export const DEFAULT_CARD_DESIGN_ID: CardDesignId = CARD_DESIGNS[0].id;

export function isCardDesignId(value: string): value is CardDesignId {
  return CARD_DESIGNS.some((design) => design.id === value);
}
