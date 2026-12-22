"use client";

import { RevealCard } from "@/components/reveal-card";
import { cn } from "@/lib/cn";
import { CARD_DESIGNS, type CardDesignId } from "@/lib/cards";

const SWATCH_CLASSES: Record<CardDesignId, string> = {
  "lantern-glow":
    "bg-[radial-gradient(90%_70%_at_50%_10%,#ffb627_0%,#e36a68_38%,#1b1147_82%)]",
  "rickshaw-art":
    "bg-[repeating-linear-gradient(135deg,var(--color-rani)_0_8px,var(--color-marigold)_8px_16px,var(--color-teal)_16px_24px)]",
  "star-night":
    "bg-[radial-gradient(circle_at_30%_25%,#fff8ff_0_1.5px,transparent_2px),radial-gradient(circle_at_75%_65%,#2ee6c5_0_1.5px,transparent_2px),linear-gradient(155deg,#1b1147,#2a1c66)]",
};

export type CardPickerProps = {
  creatorName: string;
  message: string;
  cardDesignId: CardDesignId;
  onSelectDesign: (designId: CardDesignId) => void;
};

export function CardPicker({
  creatorName,
  message,
  cardDesignId,
  onSelectDesign,
}: CardPickerProps) {
  return (
    <>
      <div role="region" aria-label="কার্ডের লাইভ প্রিভিউ">
        <RevealCard designId={cardDesignId} creatorName={creatorName} message={message} />
      </div>

      <fieldset className="min-w-0">
        <legend className="p-0 text-base font-semibold leading-snug text-milk">ডিজাইন বাছো</legend>
        <div className="mt-3 flex flex-col gap-2.5">
          {CARD_DESIGNS.map((design) => {
            const checked = design.id === cardDesignId;
            return (
              <label
                key={design.id}
                className={cn(
                  "relative flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border-2 p-3",
                  "transition-colors duration-150 motion-reduce:transition-none",
                  checked
                    ? "border-teal bg-teal/10"
                    : "border-milk/20 bg-night/50 hover:border-milk/40",
                )}
              >
                <input
                  type="radio"
                  name="card-design"
                  value={design.id}
                  checked={checked}
                  onChange={() => onSelectDesign(design.id)}
                  className="peer absolute inset-0 size-full cursor-pointer opacity-0"
                />
                <span
                  aria-hidden
                  className={cn(
                    "size-12 shrink-0 rounded-xl border border-milk/25",
                    SWATCH_CLASSES[design.id],
                  )}
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-semibold leading-snug text-milk">
                    {design.name}
                  </span>
                  <span className="block text-base leading-snug text-milk/70">
                    {design.description}
                  </span>
                </span>
                <span
                  aria-hidden
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-base font-bold leading-none",
                    checked ? "border-teal bg-teal text-night" : "border-milk/55 text-transparent",
                  )}
                >
                  ✓
                </span>
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-0 rounded-2xl peer-focus-visible:outline-3 peer-focus-visible:outline-offset-[3px] peer-focus-visible:outline-marigold"
                />
              </label>
            );
          })}
        </div>
      </fieldset>
    </>
  );
}
