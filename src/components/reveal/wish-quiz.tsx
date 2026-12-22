"use client";

import { useEffect, useRef, useState } from "react";
import { RevealCard } from "@/components/reveal-card";
import { Catch2027Game } from "@/components/reveal/catch-game";
import { Fireworks } from "@/components/reveal/fireworks";
import { GiftBox } from "@/components/reveal/gift-box";
import { WishUnavailable } from "@/components/reveal/wish-unavailable";
import { Button, buttonClassName } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { getPassScore, toBanglaNumber, type PublicWish } from "@/lib/wish";
import { playSound } from "@/lib/sounds";
import Link from "next/link";

type Phase = "quiz" | "result" | "game" | "compare" | "unavailable";

type SubmittedResult =
  | {
      passed: true;
      score: number;
      total: number;
      message: string;
      cardDesignId: string;
      wishId: string;
      wishTitle: string;
      wishBadge: string;
      wishEmoji: string;
    }
  | { passed: false; score: number; total: number };

function emptyAnswers(count: number): Array<number | null> {
  return Array.from({ length: count }, () => null);
}

function isErrorPayload(value: unknown): value is { error: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    "error" in value &&
    typeof (value as { error?: unknown }).error === "string"
  );
}

function parseSubmittedResult(value: unknown): SubmittedResult | null {
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  if (
    typeof record.passed !== "boolean" ||
    typeof record.score !== "number" ||
    !Number.isInteger(record.score) ||
    typeof record.total !== "number" ||
    !Number.isInteger(record.total) ||
    record.score < 0 ||
    record.score > record.total
  ) {
    return null;
  }
  if (record.passed) {
    if (typeof record.message !== "string" || !record.message) return null;
    return {
      passed: true,
      score: record.score,
      total: record.total,
      message: record.message,
      cardDesignId: typeof record.cardDesignId === "string" ? record.cardDesignId : "",
      wishId: typeof record.wishId === "string" ? record.wishId : "",
      wishTitle: typeof record.wishTitle === "string" && record.wishTitle ? record.wishTitle : "তোমার জন্য শুভেচ্ছা",
      wishBadge: typeof record.wishBadge === "string" && record.wishBadge ? record.wishBadge : "বন্ধু",
      wishEmoji: typeof record.wishEmoji === "string" && record.wishEmoji ? record.wishEmoji : "🎁",
    };
  }
  return { passed: false, score: record.score, total: record.total };
}

export function WishQuiz({ wish }: { wish: PublicWish }) {
  const totalQuestions = wish.questions.length;
  const passScore = getPassScore(totalQuestions);
  const [phase, setPhase] = useState<Phase>("quiz");
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Array<number | null>>(() => emptyAnswers(totalQuestions));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SubmittedResult | null>(null);
  const [giftOpened, setGiftOpened] = useState(false);
  const [fireworksOn, setFireworksOn] = useState(false);
  const [revealReady, setRevealReady] = useState(false);
  const [friendScore, setFriendScore] = useState<number | null>(null);
  const [shareNote, setShareNote] = useState<string | null>(null);
  const [focusTick, setFocusTick] = useState(0);

  const questionHeadingRef = useRef<HTMLHeadingElement>(null);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const revealRef = useRef<HTMLDivElement>(null);
  const compareRef = useRef<HTMLHeadingElement>(null);

  // Once the fireworks finish, move keyboard focus to the revealed wish card.
  useEffect(() => {
    if (!revealReady) return;
    const node = revealRef.current;
    if (!node) return;
    node.focus({ preventScroll: true });
    node.scrollIntoView({ block: "nearest" });
  }, [revealReady]);

  // After each user-driven change, focus the new heading. Only scroll to top for
  // phase changes (result/compare/unavailable) where the layout meaningfully changes.
  useEffect(() => {
    if (focusTick === 0) return;
    if (phase === "result") {
      window.scrollTo(0, 0);
      resultHeadingRef.current?.focus({ preventScroll: true });
    } else if (phase === "compare") {
      window.scrollTo(0, 0);
      compareRef.current?.focus({ preventScroll: true });
    } else if (phase === "quiz") {
      // Keep position stable during question navigation to avoid unnecessary scrolling on mobile.
      questionHeadingRef.current?.focus({ preventScroll: true });
    } else {
      window.scrollTo(0, 0);
      document.getElementById("wish-unavailable-heading")?.focus({ preventScroll: true });
    }
  }, [focusTick, phase]);

  const question = wish.questions[current];
  const selected = answers[current] ?? null;
  const isLast = current === totalQuestions - 1;
  const canSubmit = selected !== null && !submitting;

  function selectOption(optionIndex: number) {
    playSound("select");
    setAnswers((previous) =>
      previous.map((value, index) => (index === current ? optionIndex : value)),
    );
    setError(null);
  }

  function goToQuestion(index: number) {
    setCurrent(index);
    setError(null);
    setFocusTick((tick) => tick + 1);
  }

  function handleBack() {
    if (submitting || current === 0) return;
    goToQuestion(current - 1);
  }

  function handleNext() {
    if (!canSubmit) return;
    if (!isLast) {
      goToQuestion(current + 1);
      return;
    }
    void submitAnswers();
  }

  async function submitAnswers() {
    if (answers.some((value) => value === null)) {
      setError("প্রতিটা প্রশ্নের একটা উত্তর বাছতে হবে।");
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const response = await fetch(`/api/wish/${encodeURIComponent(wish.id)}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const data: unknown = await response.json().catch(() => null);

      if (response.status === 404) {
        // The box expired or was removed while the friend was answering.
        setPhase("unavailable");
        setFocusTick((tick) => tick + 1);
        return;
      }

      if (!response.ok) {
        setError(
          isErrorPayload(data) && data.error
            ? data.error
            : "উত্তর পাঠানো যায়নি। একটু পরে আবার চেষ্টা করো।",
        );
        return;
      }

      const parsed = parseSubmittedResult(data);
      if (!parsed) {
        setError("উত্তর পাঠানো যায়নি। একটু পরে আবার চেষ্টা করো।");
        return;
      }

      if (parsed.passed) {
        playSound("quizComplete");
      } else {
        playSound("wrong");
      }
      setResult(parsed);
      setPhase("result");
      setFocusTick((tick) => tick + 1);
    } catch {
      setError("ইন্টারনেটে সমস্যা হচ্ছে। একটু পরে আবার চেষ্টা করো।");
    } finally {
      setSubmitting(false);
    }
  }

  function handleGiftOpened() {
    setGiftOpened(true);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // No show to wait for: reveal the card right away.
      playSound("reveal");
      setRevealReady(true);
      return;
    }
    playSound("fireworks");
    setFireworksOn(true);
  }

  function handleRetry() {
    setAnswers(emptyAnswers(totalQuestions));
    setCurrent(0);
    setResult(null);
    setGiftOpened(false);
    setFireworksOn(false);
    setRevealReady(false);
    setFriendScore(null);
    setShareNote(null);
    setError(null);
    setPhase("quiz");
    setFocusTick((tick) => tick + 1);
  }

  function handleAcceptChallenge() {
    if (typeof wish.creatorChallengeScore !== "number") return;
    setShareNote(null);
    setPhase("game");
    window.scrollTo(0, 0);
  }

  function handleGameDone(score: number) {
    setFriendScore(score);
    setPhase("compare");
    setFocusTick((tick) => tick + 1);
  }

  async function handleShareResult() {
    const url = typeof window !== "undefined" ? window.location.origin : "";
    const creatorScore = wish.creatorChallengeScore ?? 0;
    const mine = friendScore ?? 0;
    let outcome = "আমি বন্ধুদের উইশ বক্স চ্যালেঞ্জ খেলেছি!";
    if (mine > creatorScore) outcome = "আমি ২০২৭ চ্যালেঞ্জে বন্ধুর রেকর্ড ভেঙে দিয়েছি! 🏆";
    else if (mine === creatorScore) outcome = "আমি ২০২৭ চ্যালেঞ্জে বন্ধুর সাথে ড্র করেছি! 🤝";
    else outcome = "আমি ২০২৭ চ্যালেঞ্জ খেলেছি! 😄";

    const text = `${outcome}\nআমার স্কোর: ${toBanglaNumber(mine)} | ${wish.creatorName}-এর স্কোর: ${toBanglaNumber(creatorScore)}\n${url}`;
    setShareNote(null);

    if (navigator.share) {
      try {
        await navigator.share({ title: "উইশ বক্স ২০২৭", text });
        return;
      } catch {
        // cancelled/fallback
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setShareNote("রেজাল্ট কপি হয়ে গেছে!");
    } catch {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
    }
  }

  if (phase === "unavailable") {
    return <WishUnavailable kind="missing" />;
  }

  if (phase === "game") {
    return (
      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between gap-3">
          <p className="font-heading text-xl leading-none text-milk">উইশ বক্স ২০২৭</p>
        </header>

        <section className="mt-4 flex flex-1 flex-col gap-3 sm:mt-6 sm:gap-4" aria-labelledby="catch-game-heading">
          <header className="flex flex-col gap-1">
            <p className="text-sm font-semibold text-marigold sm:text-base">চ্যালেঞ্জ চলছে!</p>
            <h1
              id="catch-game-heading"
              className="font-heading text-[1.75rem] leading-tight text-milk sm:text-[2rem]"
            >
              ২০২৭ ধরো
            </h1>
            <p className="text-sm leading-relaxed text-milk/75 sm:text-base">
              {wish.creatorName}-এর স্কোর {toBanglaNumber(wish.creatorChallengeScore ?? 0)}। এখন তোমার পালা!
            </p>
          </header>

          <Catch2027Game
            creatorName={wish.creatorName}
            creatorChallengeScore={wish.creatorChallengeScore}
            skipIntro
            onDone={handleGameDone}
          />
        </section>
      </div>
    );
  }

  if (phase === "compare" && typeof friendScore === "number") {
    const creatorScore = wish.creatorChallengeScore ?? 0;
    const won = friendScore > creatorScore;
    const tied = friendScore === creatorScore;

    return (
      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between gap-3">
          <p className="font-heading text-xl leading-none text-milk">উইশ বক্স ২০২৭</p>
        </header>

        <section className="mt-6 flex flex-1 flex-col gap-5" aria-labelledby="compare-heading">
          <header className="flex flex-col gap-2">
            <p className="text-base font-semibold text-marigold">চ্যালেঞ্জ রেজাল্ট</p>
            <h1
              ref={compareRef}
              id="compare-heading"
              tabIndex={-1}
              className="font-heading text-[2rem] leading-tight text-milk outline-none"
            >
              {won
                ? "ওয়াও! তুই আমার রেকর্ড ভেঙে দিয়েছিস! 🏆"
                : tied
                  ? "সমান সমান! কেউ কাউকে হারাতে পারলি না! 🤝"
                  : "হাহাহা! আমার রেকর্ড ভাঙা এত সহজ না! 😂"}
            </h1>
          </header>

          <Card className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="min-w-0 rounded-2xl border border-milk/10 bg-night/40 px-2 py-4 text-center sm:px-3">
                <p className="break-words text-sm leading-snug text-milk/70">{wish.creatorName}-এর স্কোর</p>
                <p className="mt-1 font-heading text-4xl leading-none text-marigold">{toBanglaNumber(creatorScore)}</p>
              </div>
              <div className="min-w-0 rounded-2xl border border-teal/20 bg-teal/10 px-2 py-4 text-center sm:px-3">
                <p className="text-sm leading-snug text-milk/70">তোমার স্কোর</p>
                <p className="mt-1 font-heading text-4xl leading-none text-teal">{toBanglaNumber(friendScore)}</p>
              </div>
            </div>
            <p className="text-center text-base leading-relaxed text-milk/80">
              {won
                ? "দারুণ খেলেছো! এবার বন্ধুদের পাঠাও এই চ্যালেঞ্জ।"
                : tied
                  ? "দারুণ লড়াই! এখন অন্য বন্ধুকে চ্যালেঞ্জ দাও।"
                  : "এইবার হার মানলে চলবে না — তুমি নিজেই একটা চ্যালেঞ্জ বানাও!"}
            </p>
          </Card>

          <div className="flex flex-col gap-3">
            <Button size="lg" fullWidth onClick={handleShareResult}>
              রেজাল্ট শেয়ার করো
            </Button>
            {shareNote ? (
              <p role="status" className="text-center text-base text-teal">
                {shareNote}
              </p>
            ) : null}
            <Link href="/" className={buttonClassName({ size: "lg", fullWidth: true })}>
              তুমিও বানাও
            </Link>
          </div>
        </section>
      </div>
    );
  }

  if (phase === "result" && result) {
    const passed = result.passed;
    const hasCreatorChallenge = typeof wish.creatorChallengeScore === "number";

    return (
      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between gap-3">
          <p className="font-heading text-xl leading-none text-milk">উইশ বক্স ২০২৭</p>
        </header>

        <section
          className="mt-6 flex flex-1 flex-col gap-5"
          aria-labelledby="friend-result-heading"
        >
          <header className="flex flex-col gap-2">
            <p
              className={cn(
                "text-base font-semibold",
                passed && giftOpened ? "text-teal" : "text-marigold",
              )}
            >
              {passed
                ? giftOpened
                  ? "বাক্সটা খুলে গেছে!"
                  : "একটা চমক তোমার জন্য!"
                : "আরেকটু হলেই হয়ে যেত!"}
            </p>
            <h1
              ref={resultHeadingRef}
              id="friend-result-heading"
              tabIndex={-1}
              className="font-heading text-[2rem] leading-tight text-milk outline-none"
            >
              {passed ? "তুমি বন্ধু চিনতে পেরেছো!" : "একটু ভুল হয়ে গেল!"}
            </h1>
          </header>

          {!(passed && revealReady) ? (
            <Card className="flex flex-col items-center gap-1.5 text-center">
              <p className="text-base text-milk/70">তোমার স্কোর</p>
              <p className="font-heading text-5xl leading-none text-marigold">
                {toBanglaNumber(result.score)}/{toBanglaNumber(result.total)}
              </p>
              <p className="mt-1 text-base leading-relaxed text-milk/80">
                {passed
                  ? "দারুণ! এবার বাক্সটা ট্যাপ করো।"
                  : `${toBanglaNumber(totalQuestions)}টার মধ্যে ${toBanglaNumber(passScore)}টা মিললেই বাক্স খুলবে। আবার চেষ্টা করো, তুমি পারবে!`}
              </p>
            </Card>
          ) : null}

          {passed ? (
            <>
              {!revealReady ? <GiftBox onOpened={handleGiftOpened} /> : null}
              {fireworksOn ? <Fireworks onDone={() => { playSound("reveal"); setRevealReady(true); }} /> : null}
              {revealReady ? (
                <div
                  ref={revealRef}
                  tabIndex={-1}
                  data-reveal=""
                  aria-label="তোমার জন্য শুভেচ্ছার কার্ড"
                  className="flex flex-col gap-5 outline-none"
                >
                  <Card className="flex flex-col items-center gap-2 text-center">
                    <p className="text-base text-milk/70">তোমার কুইজ স্কোর</p>
                    <p className="font-heading text-5xl leading-none text-marigold">
                      {toBanglaNumber(result.score)}/{toBanglaNumber(result.total)}
                    </p>
                    <span className="mt-1 inline-flex min-h-9 items-center rounded-full border border-teal/35 bg-teal/10 px-4 py-2 text-base font-semibold leading-none text-teal">
                      {result.wishEmoji} {result.wishBadge}
                    </span>
                    <p className="mt-1 font-heading text-2xl leading-tight text-milk">
                      {result.wishTitle}
                    </p>
                  </Card>

                  <RevealCard
                    designId={result.cardDesignId}
                    creatorName={wish.creatorName}
                    message={result.message}
                  />

                  <Card className="flex flex-col gap-4 text-center">
                    <p className="text-base font-semibold text-marigold">ফ্রেন্ডশিপ চ্যালেঞ্জ</p>
                    <h2 className="font-heading text-2xl leading-tight text-milk">
                      {wish.creatorName} তোকে একটা Challenge দিয়েছে! 🔥
                    </h2>
                    <p className="text-base leading-relaxed text-milk/80">
                      দেখি তুই ওর রেকর্ড ভাঙতে পারিস কিনা!
                    </p>

                    {hasCreatorChallenge ? (
                      <>
                        <div className="rounded-2xl border border-marigold/25 bg-marigold/10 px-4 py-4">
                          <p className="text-base text-milk/75">Creator&apos;s Score</p>
                          <p className="mt-1 font-heading text-5xl leading-none text-marigold">
                            {toBanglaNumber(wish.creatorChallengeScore ?? 0)}
                          </p>
                        </div>
                        <Button size="lg" fullWidth onClick={handleAcceptChallenge}>
                          চ্যালেঞ্জ গ্রহণ কর 🚀
                        </Button>
                      </>
                    ) : (
                      <div className="rounded-2xl border border-milk/15 bg-night/40 px-4 py-4">
                        <p className="text-base leading-relaxed text-milk/80">
                          {wish.creatorName} এখনো তার চ্যালেঞ্জ স্কোর তৈরি করেনি। একটু পরে এসে আবার দেখো।
                        </p>
                      </div>
                    )}
                  </Card>
                </div>
              ) : null}
            </>
          ) : (
            <Button size="lg" fullWidth onClick={handleRetry}>
              আবার চেষ্টা করো
            </Button>
          )}
        </section>
      </div>
    );
  }

  if (!question) {
    // Should never happen: the server only sends complete wishes.
    return <WishUnavailable kind="missing" />;
  }

  const questionHeadingId = `friend-question-${question.id}`;

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex items-center justify-between gap-3">
        <p className="font-heading text-xl leading-none text-milk">উইশ বক্স ২০২৭</p>
        <p className="text-base leading-none text-milk/70">
          প্রশ্ন {toBanglaNumber(current + 1)}/{toBanglaNumber(totalQuestions)}
        </p>
      </header>

      <section className="mt-4 flex flex-1 flex-col" aria-labelledby={current === 0 ? "friend-greeting-heading" : questionHeadingId}>
        {current === 0 ? (
          <header className="flex flex-col gap-1.5">
            <p className="text-base font-semibold text-marigold">তোমার জন্য একটা উইশ!</p>
            <h1
              id="friend-greeting-heading"
              className="font-heading text-[1.75rem] leading-tight text-milk sm:text-[2rem]"
            >
              <span className="text-marigold">{wish.creatorName}</span> তোমার জন্য একটা উইশ বক্স পাঠিয়েছে!
            </h1>
            <p className="text-sm leading-relaxed text-milk/75 sm:text-base">
              {toBanglaNumber(totalQuestions)}টা প্রশ্নের উত্তর দাও। {toBanglaNumber(passScore)}টা মিললেই বাক্সটা খুলবে!
            </p>
          </header>
        ) : (
          <h1 id="friend-greeting-heading" className="sr-only">বন্ধুর প্রশ্নের উত্তর দাও</h1>
        )}

        <div
          className="mt-3 sm:mt-4"
          role="progressbar"
          aria-label="প্রশ্নের অগ্রগতি"
          aria-valuemin={1}
          aria-valuemax={totalQuestions}
          aria-valuenow={current + 1}
          aria-valuetext={`প্রশ্ন ${toBanglaNumber(current + 1)} / ${toBanglaNumber(totalQuestions)}`}
        >
          <div aria-hidden className="flex gap-1.5">
            {wish.questions.map((item, index) => (
              <span
                key={item.id}
                className={cn(
                  "h-2.5 flex-1 rounded-full transition-colors duration-200 motion-reduce:transition-none",
                  index <= current ? "bg-marigold" : "bg-milk/15",
                )}
              />
            ))}
          </div>
        </div>

        <Card className="mt-3 flex flex-col gap-3 p-4 sm:p-5">
          <div className="flex flex-col gap-1">
            <p className="text-base font-semibold text-marigold">
              প্রশ্ন {toBanglaNumber(current + 1)}
            </p>
            <h2
              ref={questionHeadingRef}
              id={questionHeadingId}
              tabIndex={-1}
              className="font-heading text-[1.35rem] leading-snug text-milk outline-none sm:text-2xl"
            >
              {question.text}
            </h2>
          </div>

          <div
            role="group"
            aria-labelledby={questionHeadingId}
            className="grid grid-cols-2 gap-2"
          >
            {question.options.map((option, optionIndex) => {
              const chosen = selected === optionIndex;
              return (
                <button
                  key={optionIndex}
                  type="button"
                  aria-pressed={chosen}
                  onClick={() => selectOption(optionIndex)}
                  className={cn(
                    "flex min-h-12 items-center gap-2 rounded-xl border-2 px-3 py-2.5 text-start text-[15px] font-medium leading-snug sm:text-base",
                    "transition-colors duration-150 motion-reduce:transition-none",
                    chosen
                      ? "border-teal bg-teal/15 text-milk"
                      : "border-milk/20 bg-night/50 text-milk hover:border-milk/40",
                  )}
                >
                  <span aria-hidden className="shrink-0 text-xl leading-none">
                    {option.emoji}
                  </span>
                  <span className="min-w-0 flex-1 break-words">{option.label}</span>
                  {chosen ? (
                    <span aria-hidden className="shrink-0 font-bold text-teal">
                      ✓
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </Card>

        {error ? (
          <p
            role="alert"
            className="mt-4 rounded-2xl border-2 border-rani/60 bg-rani/10 px-4 py-3 text-base font-medium leading-snug text-rani-soft"
          >
            {error}
          </p>
        ) : null}

        <div className="mt-4 flex gap-3 pb-1">
          {current > 0 ? (
            <Button variant="secondary" size="lg" onClick={handleBack} disabled={submitting}>
              পেছনে
            </Button>
          ) : null}
          <Button size="lg" className="flex-1" onClick={handleNext} disabled={!canSubmit}>
            {isLast
              ? submitting
                ? "উত্তর দেখা হচ্ছে..."
                : "উত্তর জমা দাও"
              : "পরের প্রশ্ন"}
          </Button>
        </div>
        {submitting ? (
          <p role="status" className="mt-3 text-center text-base leading-snug text-milk/70">
            তোমার স্কোর দেখা হচ্ছে...
          </p>
        ) : null}
      </section>
    </div>
  );
}
