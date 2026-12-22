"use client";

import { useEffect, useRef, useState } from "react";
import { Button, buttonClassName } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { WISH_EXPIRY_DAYS, toBanglaNumber } from "@/lib/wish";

const SHARE_TITLE = "উইশ বক্স ২০২৭";

type Status = { text: string; tone: "ok" | "error" };

function buildChallengeShareText(url: string, score: number | null): string {
  if (typeof score === "number") {
    return `আমি উইশ বক্স ২০২৭-এ ${toBanglaNumber(score)} স্কোর করেছি! 🎮 আমার চ্যালেঞ্জটা নাও: ${url}`;
  }
  return `আমি তোমার জন্য একটা উইশ বক্স পাঠালাম! 🎁 ${url}`;
}

async function writeClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Permission denied or insecure context: fall through to the legacy path.
  }

  try {
    const helper = document.createElement("textarea");
    helper.value = text;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.top = "0";
    helper.style.left = "0";
    helper.style.opacity = "0";
    document.body.appendChild(helper);
    helper.focus();
    helper.select();
    const succeeded = document.execCommand("copy");
    helper.remove();
    return succeeded;
  } catch {
    return false;
  }
}

export function SuccessScreen({ url, challengeScore }: { url: string; challengeScore?: number | null }) {
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState<Status | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const copiedTimerRef = useRef<number | undefined>(undefined);

  // The screen only appears after a client-side action, so reading navigator here is safe.
  const canNativeShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
  const shareText = buildChallengeShareText(url, typeof challengeScore === "number" ? challengeScore : null);
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    return () => window.clearTimeout(copiedTimerRef.current);
  }, []);

  async function handleCopy() {
    const succeeded = await writeClipboard(url);
    if (!succeeded) {
      setCopied(false);
      setStatus({
        text: "কপি করা যায়নি। লিংকটা চেপে ধরে কপি করো।",
        tone: "error",
      });
      return;
    }

    setCopied(true);
    setStatus({ text: "লিংক কপি হয়ে গেছে!", tone: "ok" });
    window.clearTimeout(copiedTimerRef.current);
    copiedTimerRef.current = window.setTimeout(() => setCopied(false), 2500);
  }

  async function handleNativeShare() {
    try {
      await navigator.share({ title: SHARE_TITLE, text: shareText, url });
      setStatus({ text: "শেয়ার হয়ে গেছে!", tone: "ok" });
    } catch (error) {
      // Closing the share sheet is not an error worth shouting about.
      if (error instanceof DOMException && error.name === "AbortError") return;
      setStatus({
        text: "শেয়ার করা যায়নি। হোয়াটসঅ্যাপে পাঠাও বা লিংক কপি করো।",
        tone: "error",
      });
    }
  }

  return (
    <section className="flex flex-1 flex-col gap-6" aria-labelledby="success-heading">
      <header className="flex flex-col gap-2">
        <p className="text-base font-semibold text-teal">চ্যালেঞ্জ তৈরি!</p>
        <h1
          ref={headingRef}
          id="success-heading"
          tabIndex={-1}
          className="font-heading text-[2rem] leading-tight text-milk outline-none"
        >
          {typeof challengeScore === "number"
            ? `তোমার Challenge Score: ${toBanglaNumber(challengeScore)} 🏆`
            : "তোমার চ্যালেঞ্জ লিংক তৈরি!"}
        </h1>
        <p className="text-base leading-relaxed text-milk/80">
          এবার এই স্কোর দিয়ে বন্ধুকে চ্যালেঞ্জ দাও!
        </p>
      </header>

      {typeof challengeScore === "number" ? (
        <Card className="flex flex-col items-center gap-2 text-center">
          <p className="text-base text-milk/70">তোমার চ্যালেঞ্জ স্কোর</p>
          <p className="font-heading text-5xl leading-none text-marigold">
            {toBanglaNumber(challengeScore)}
          </p>
        </Card>
      ) : null}

      <Card className="flex flex-col gap-3">
        <p id="share-link-label" className="text-base font-semibold text-milk">
          তোমার চ্যালেঞ্জ লিংক
        </p>
        <p
          aria-labelledby="share-link-label"
          className="select-all break-all rounded-2xl border border-milk/15 bg-night/60 px-4 py-3 text-base leading-relaxed text-milk"
        >
          {url}
        </p>
        <p className="text-base leading-relaxed text-milk/70">
          লিংকটা {toBanglaNumber(WISH_EXPIRY_DAYS)} দিন পর্যন্ত খোলা থাকবে।
        </p>
      </Card>

      <div className="flex flex-col gap-5">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClassName({ size: "lg", fullWidth: true })}
        >
          হোয়াটসঅ্যাপে চ্যালেঞ্জ পাঠাও
        </a>

        {canNativeShare ? (
          <Button variant="secondary" size="lg" fullWidth onClick={handleNativeShare}>
            চ্যালেঞ্জ শেয়ার করো
          </Button>
        ) : null}

        <Button variant="secondary" size="lg" fullWidth onClick={handleCopy}>
          {copied ? "কপি হয়ে গেছে!" : "চ্যালেঞ্জ লিংক কপি করো"}
        </Button>
      </div>

      <p
        role="status"
        aria-live="polite"
        className={cn(
          "min-h-6 text-center text-base font-medium leading-snug",
          status?.tone === "error" ? "text-rani-soft" : "text-teal",
        )}
      >
        {status?.text ?? ""}
      </p>
    </section>
  );
}
