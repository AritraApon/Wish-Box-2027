"use client";

import { useEffect, useSyncExternalStore } from "react";
import { initSoundUnlock, isSoundEnabled, toggleSoundEnabled, subscribeSoundEnabled, playSound } from "@/lib/sounds";
import { cn } from "@/lib/cn";

export function SoundToggle({ className }: { className?: string }) {
  const enabled = useSyncExternalStore(subscribeSoundEnabled, isSoundEnabled, () => true);

  useEffect(() => {
    return initSoundUnlock();
  }, []);

  function handleToggle() {
    const next = toggleSoundEnabled();
    if (next) playSound("click");
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      className={cn(
        "inline-flex min-h-12 min-w-12 items-center justify-center rounded-2xl border-2 border-milk/20 bg-card/85 px-3 text-base font-semibold text-milk shadow-[0_4px_0_0_#0c0728] backdrop-blur-sm",
        "transition-[translate,box-shadow,background-color,border-color] duration-100 active:translate-y-[4px] active:shadow-[0_0_0_0_#0c0728]",
        "hover:border-milk/40 focus-visible:outline-marigold",
        className,
      )}
      aria-label={enabled ? "সাউন্ড বন্ধ করো" : "সাউন্ড চালু করো"}
      aria-pressed={enabled}
      title={enabled ? "সাউন্ড চালু" : "সাউন্ড বন্ধ"}
    >
      <span aria-hidden className="text-xl leading-none">
        {enabled ? "🔊" : "🔇"}
      </span>
      <span className="ml-2 hidden text-sm leading-none sm:inline">{enabled ? "সাউন্ড" : "বন্ধ"}</span>
    </button>
  );
}
