'use client';

import { useEffect, useRef, useState } from "react";
import { RevealCard } from "@/components/reveal-card";
import { Catch2027Game } from "@/components/reveal/catch-game";
import { Fireworks } from "@/components/reveal/fireworks";
import { GiftBox } from "@/components/reveal/gift-box";
import { WishUnavailable } from "@/components/reveal/wish-unavailable";
import { Button, buttonClassName } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { toBanglaNumber, type PublicWish } from "@/lib/wish";
import { playSound } from "@/lib/sounds";
import Link from "next/link";

type Phase = "quiz" | "result" | "game" | "compare" | "unavailable";

type ReviewItem = {
  questionId: string;
  questionText: string;
  options: Array<{ emoji: string; label: string; image?: string }>;
  friendAnswerIndex: number;
  correctAnswerIndex: number;
  isCorrect: boolean;
};

type SubmittedResult = {
  passed: true;
  score: number;
  total: number;
  message: string;
  cardDesignId: string;
  wishId: string;
  wishTitle: string;
  wishBadge: string;
  wishEmoji: string;
  review: ReviewItem[];
};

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

function asReview(value: unknown): ReviewItem[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (typeof item !== "object" || item === null) return [];
    const r = item as Record<string, unknown>;
    if (typeof r.questionId !== "string" || typeof r.questionText !== "string") return [];
    if (!Array.isArray(r.options)) return [];
    const options = r.options.flatMap((opt) => {
      if (typeof opt !== "object" || opt === null) return [];
      const o = opt as Record<string, unknown>;
      if (typeof o.emoji !== "string" || typeof o.label !== "string") return [];
      return [{ emoji: o.emoji, label: o.label, ...(typeof o.image === "string" ? { image: o.image } : {}) }];
    });
    if (typeof r.friendAnswerIndex !== "number" || typeof r.correctAnswerIndex !== "number") return [];
    return [{
      questionId: r.questionId,
      questionText: r.questionText,
      options,
      friendAnswerIndex: r.friendAnswerIndex,
      correctAnswerIndex: r.correctAnswerIndex,
      isCorrect: r.isCorrect === true,
    }];
  });
}

function parseSubmittedResult(value: unknown): SubmittedResult | null {
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  if (
    typeof record.score !== "number" ||
    !Number.isInteger(record.score) ||
    typeof record.total !== "number" ||
    !Number.isInteger(record.total) ||
    record.score < 0 ||
    record.score > record.total
  ) {
    return null;
  }
  // Always treat as a completed result (no fail gate).
  return {
    passed: true,
    score: record.score,
    total: record.total,
    message: typeof record.message === "string" && record.message ? record.message : "শুভ নববর্ষ ২০২৭!",
    cardDesignId: typeof record.cardDesignId === "string" ? record.cardDesignId : "",
    wishId: typeof record.wishId === "string" ? record.wishId : "",
    wishTitle: typeof record.wishTitle === "string" && record.wishTitle ? record.wishTitle : "নতুন বছরে শুভকামনা",
    wishBadge: typeof record.wishBadge === "string" && record.wishBadge ? record.wishBadge : "বন্ধু",
    wishEmoji: typeof record.wishEmoji === "string" && record.wishEmoji ? record.wishEmoji : "🎁",
    review: asReview(record.review),
  };
}

export function WishQuiz({ wish }: { wish: PublicWish }) {
  const totalQuestions = wish.questions.length;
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
  const [showReview, setShowReview] = useState(false);
  const [challengeDeclined, setChallengeDeclined] = useState(false);

  const questionHeadingRef = useRef<HTMLHeadingElement>(null);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const revealRef = useRef<HTMLDivElement>(null);
  const compareRef = useRef<HTMLHeadingElement>(null);
  const reviewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!revealReady) return;
    const node = revealRef.current;
    if (!node) return;
    node.focus({ preventScroll: true });
    node.scrollIntoView({ block: "nearest" });
  }, [revealReady]);

  useEffect(() => {
    if (focusTick === 0) return;
    if (phase === "result") {
      window.scrollTo(0, 0);
      resultHeadingRef.current?.focus({ preventScroll: true });
    } else if (phase === "compare") {
      window.scrollTo(0, 0);
      compareRef.current?.focus({ preventScroll: true });
    } else if (phase === "quiz") {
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
    setAnswers((previous) => previous.map((value, index) => (index === current ? optionIndex : value)));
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
      setError("সবগুলো প্রশ্নের উত্তর দিতে হবে।");
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const response = await fetch("/api/wish/" + encodeURIComponent(wish.id) + "/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const data: unknown = await response.json().catch(() => null);

      if (response.status === 404) {
        setPhase("unavailable");
        setFocusTick((tick) => tick + 1);
        return;
      }

      if (!response.ok) {
        setError(isErrorPayload(data) && data.error ? data.error : "কিছু একটা সমস্যা হয়েছে। একটু পরে আবার চেষ্টা করো।");
        return;
      }

      const parsed = parseSubmittedResult(data);
      if (!parsed) {
        setError("কিছু একটা সমস্যা হয়েছে। একটু পরে আবার চেষ্টা করো।");
        return;
      }

      playSound("quizComplete");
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
      playSound("reveal");
      setRevealReady(true);
      return;
    }
    playSound("fireworks");
    setFireworksOn(true);
  }

  function handleAcceptChallenge() {
    if (typeof wish.creatorChallengeScore !== "number") return;
    setShareNote(null);
    setPhase("game");
    window.scrollTo(0, 0);
  }

  function handleDeclineChallenge() {
    setChallengeDeclined(true);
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
    let outcome = "আমি উইশ বক্স ২০২৭ চ্যালেঞ্জ খেলেছি!";
    if (mine > creatorScore) outcome = "ওয়াও! আমি তোমার রেকর্ড ভেঙে দিয়েছি! 🏆";
    else if (mine === creatorScore) outcome = "সমান সমান! কেউ কাউকে হারাতে পারল না! 🤝";
    else outcome = "তোমার রেকর্ড ভাঙা গেল না! 😂";

    const text = outcome + "\nআমার স্কোর: " + toBanglaNumber(mine) + " | " + wish.creatorName + "-এর স্কোর: " + toBanglaNumber(creatorScore) + "\n" + url;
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
      setShareNote("কপি হয়ে গেছে!");
    } catch {
      window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank", "noopener,noreferrer");
    }
  }

  if (phase === "unavailable") {
    return <WishUnavailable kind="missing" />;
  }

  if (phase === "game") {
    return (
      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between gap-3">
          <p className="font-heading text-lg leading-none text-milk sm:text-xl">উইশ বক্স ২০২৭</p>
        </header>

        <section className="mt-2 flex flex-1 flex-col gap-2 sm:mt-4 sm:gap-3" aria-labelledby="catch-game-heading">
          <header className="flex flex-col gap-1">
            <p className="text-sm font-semibold text-marigold sm:text-base">চ্যালেঞ্জ মোড!</p>
            <h1 id="catch-game-heading" className="font-heading text-[1.75rem] leading-tight text-milk sm:text-[2rem]">
              ধরো ২০২৭
            </h1>
            <p className="text-sm leading-relaxed text-milk/75 sm:text-base">
              {wish.creatorName}-এর স্কোর {toBanglaNumber(wish.creatorChallengeScore ?? 0)}। তুমি পারবে?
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
    const heading = won
      ? "ওয়াও! তুই আমার রেকর্ড ভেঙে দিয়েছিস! 🏆"
      : tied
        ? "সমান সমান! কেউ কাউকে হারাতে পারলি না! 🤝"
        : "হাহাহা! আমার রেকর্ড ভাঙা এত সহজ না! 😂";
    const message = won
      ? "দারুণ খেলেছ! এবার বন্ধুদের চ্যালেঞ্জ করতে নিজের উইশ বক্স বানাও।"
      : tied
        ? "দারুণ লড়াই! এবার নিজের উইশ বক্স বানিয়ে বন্ধুদের চ্যালেঞ্জ করো।"
        : "এইবার তুমি চ্যালেঞ্জ দাও — নিজের উইশ বক্স বানিয়ে বন্ধুদের পাঠাও!";

    return (
      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between gap-3">
          <p className="font-heading text-lg leading-none text-milk sm:text-xl">উইশ বক্স ২০২৭</p>
        </header>

        <section className="mt-3 flex flex-1 flex-col gap-4 sm:mt-5 sm:gap-5" aria-labelledby="compare-heading">
          <header className="flex flex-col gap-1.5">
            <p className="text-sm font-semibold text-marigold sm:text-base">চ্যালেঞ্জের ফলাফল</p>
            <h1
              ref={compareRef}
              id="compare-heading"
              tabIndex={-1}
              className="font-heading text-[1.75rem] leading-tight text-milk outline-none sm:text-[2rem]"
            >
              {heading}
            </h1>
          </header>

          <Card className="flex flex-col gap-4 p-4 sm:p-5">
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
            <p className="text-center text-base leading-relaxed text-milk/80">{message}</p>
          </Card>

          <div className="flex flex-col gap-3">
            <Link href="/" className={buttonClassName({ size: "lg", fullWidth: true })}>
              তুমিও বানাও
            </Link>
            <Button variant="secondary" size="lg" fullWidth onClick={handleShareResult}>
              ফলাফল শেয়ার করো
            </Button>
            {shareNote ? (
              <p role="status" className="text-center text-base text-teal">
                {shareNote}
              </p>
            ) : null}
          </div>
        </section>
      </div>
    );
  }

  if (phase === "result" && result) {
    const hasCreatorChallenge = typeof wish.creatorChallengeScore === "number";
    const percent = result.total > 0 ? Math.round((result.score / result.total) * 100) : 0;
    const scoreFeedback = result.score === result.total
      ? "দারুণ! সব উত্তর মিলেছে।"
      : result.score >= Math.ceil(result.total * 0.7)
        ? "ভালো হয়েছে! চল উপহারটা খুলো।"
        : result.score > 0
          ? "চেষ্টা ভালো হয়েছে! এবার উপহারটা দেখো।"
          : "ঠিক আছে, উপহারটা তো তোমারই!";

    return (
      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between gap-3">
          <p className="font-heading text-lg leading-none text-milk sm:text-xl">উইশ বক্স ২০২৭</p>
        </header>

        <section className="mt-2 flex flex-1 flex-col gap-3 sm:mt-4 sm:gap-4" aria-labelledby="friend-result-heading">
          {/* Section A: Quiz Result (compact) */}
          <header className="flex flex-col gap-1">
            <p className={cn("text-sm font-semibold sm:text-base", giftOpened ? "text-teal" : "text-marigold")}>
              {giftOpened ? "উপহার খুলে গেছে!" : "কুইজ কমপ্লিট!"}
            </p>
            <h1
              ref={resultHeadingRef}
              id="friend-result-heading"
              tabIndex={-1}
              className="font-heading text-[1.65rem] leading-tight text-milk outline-none sm:text-[2rem]"
            >
              তোমার ফলাফল
            </h1>
          </header>

          <Card className="flex flex-col gap-2 p-4 text-center sm:p-5">
            <p className="text-sm font-medium text-milk/70 sm:text-base">১০টির মধ্যে সঠিক</p>
            <p className="font-heading text-[2.75rem] leading-none text-marigold sm:text-5xl">
              {toBanglaNumber(result.score)}/{toBanglaNumber(result.total)}
            </p>
            <p className="text-sm text-milk/70 sm:text-base">সঠিক উত্তর: {toBanglaNumber(percent)}%</p>
            <p className="text-base leading-relaxed text-milk/85">{scoreFeedback}</p>
          </Card>

          {!revealReady ? <GiftBox onOpened={handleGiftOpened} /> : null}
          {fireworksOn ? <Fireworks onDone={() => { playSound("reveal"); setRevealReady(true); }} /> : null}

          {revealReady ? (
            <div
              ref={revealRef}
              tabIndex={-1}
              data-reveal=""
              aria-label="তোমার জন্য নিউ ইয়ার উইশ"
              className="flex flex-col gap-3 outline-none sm:gap-4"
            >
              {/* Section B: New Year Wish Card */}
              <div className="flex flex-col gap-2">
                <div className="flex flex-col items-center gap-1 text-center">
                  <span className="inline-flex min-h-9 items-center rounded-full border border-teal/35 bg-teal/10 px-4 py-2 text-sm font-semibold leading-none text-teal sm:text-base">
                    {result.wishEmoji} {result.wishBadge}
                  </span>
                  <p className="font-heading text-xl leading-tight text-milk sm:text-2xl">
                    {result.wishTitle}
                  </p>
                </div>

                <RevealCard
                  designId={result.cardDesignId}
                  creatorName={wish.creatorName}
                  message={result.message}
                />
              </div>

              {/* Section C: Friendship Challenge */}
              {hasCreatorChallenge ? (
                <Card className="flex flex-col gap-3 p-4 sm:p-5">
                  <div className="flex flex-col gap-1">
                    <p className="text-sm font-semibold text-marigold sm:text-base">বন্ধুত্বের চ্যালেঞ্জ</p>
                    <h2 className="font-heading text-[1.45rem] leading-tight text-milk sm:text-2xl">
                      {wish.creatorName} তোমাকে চ্যালেঞ্জ করেছে!
                    </h2>
                    <p className="text-base leading-relaxed text-milk/80">
                      {wish.creatorName} Catch 2027 গেমে এই স্কোর করেছে। তুমি চ্যালেঞ্জ নিলে এখনই খেলবে।
                    </p>
                  </div>

                  <div className="rounded-2xl border border-marigold/25 bg-marigold/10 px-4 py-3 text-center">
                    <p className="text-sm text-milk/75 sm:text-base">{wish.creatorName}-এর স্কোর</p>
                    <p className="mt-1 font-heading text-4xl leading-none text-marigold sm:text-5xl">
                      {toBanglaNumber(wish.creatorChallengeScore ?? 0)}
                    </p>
                  </div>

                  {!challengeDeclined ? (
                    <div className="flex flex-col gap-2">
                      <Button size="lg" fullWidth onClick={handleAcceptChallenge}>
                        চ্যালেঞ্জ গ্রহণ করো
                      </Button>
                      <Button variant="secondary" size="md" fullWidth onClick={handleDeclineChallenge}>
                        চ্যালেঞ্জ খেলব না
                      </Button>
                      <p className="text-center text-sm leading-relaxed text-milk/65">
                        গ্রহণ করলে গেম শুরু হবে। না খেললেও তুমি নিজের উইশ বক্স বানাতে পারবে।
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3 rounded-2xl border border-teal/25 bg-teal/10 px-4 py-4 text-center">
                      <p className="text-base font-semibold text-milk">ঠিক আছে, কোনো সমস্যা নেই!</p>
                      <p className="text-base leading-relaxed text-milk/80">
                        এবার তুমি নিজের উইশ বক্স বানিয়ে বন্ধুদের চ্যালেঞ্জ করো।
                      </p>
                      <Link href="/" className={buttonClassName({ size: "lg", fullWidth: true })}>
                        তুমিও বানাও
                      </Link>
                    </div>
                  )}
                </Card>
              ) : (
                <Card className="flex flex-col gap-3 p-4 text-center sm:p-5">
                  <p className="text-base leading-relaxed text-milk/80">
                    {wish.creatorName} এখনো চ্যালেঞ্জ স্কোর সেট করেনি। তুমি চাইলে নিজের উইশ বক্স বানাতে পারো।
                  </p>
                  <Link href="/" className={buttonClassName({ size: "lg", fullWidth: true })}>
                    তুমিও বানাও
                  </Link>
                </Card>
              )}

              <div className="flex flex-col gap-3">
                <Button
                  variant="secondary"
                  size="md"
                  fullWidth
                  onClick={() => {
                    const next = !showReview;
                    setShowReview(next);
                    if (next) setTimeout(() => reviewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
                  }}
                >
                  {showReview ? "উত্তরগুলো লুকাও" : "উত্তরগুলো দেখে নাও"}
                </Button>

                {showReview ? (
                  <div ref={reviewRef} className="flex flex-col gap-3" aria-label="উত্তরের রিভিউ">
                    {result.review.length === 0 ? (
                      <Card>
                        <p className="text-base text-milk/80">রিভিউ এর তথ্য পাওয়া যায়নি।</p>
                      </Card>
                    ) : (
                      result.review.map((item, index) => {
                        const friendOption = item.options[item.friendAnswerIndex];
                        const correctOption = item.options[item.correctAnswerIndex];
                        return (
                          <Card key={item.questionId} className="flex flex-col gap-3 p-4">
                            <div className="flex items-start gap-2">
                              <span className={cn("mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-bold", item.isCorrect ? "bg-teal/20 text-teal" : "bg-rani/20 text-rani-soft")}>
                                {item.isCorrect ? "✓" : "✕"}
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-semibold text-milk/65">প্রশ্ন {toBanglaNumber(index + 1)}</p>
                                <p className="mt-0.5 text-base font-semibold leading-snug text-milk">{item.questionText}</p>
                              </div>
                            </div>

                            <div className="flex flex-col gap-2">
                              <div className={cn("rounded-xl border px-3 py-2", item.isCorrect ? "border-teal/35 bg-teal/10" : "border-rani/35 bg-rani/10")}>
                                <p className="text-sm text-milk/70">তোমার উত্তর</p>
                                <p className="mt-1 text-base font-medium text-milk">{friendOption?.label ?? "উত্তর পাওয়া যায়নি"}</p>
                              </div>
                              {!item.isCorrect ? (
                                <div className="rounded-xl border border-teal/35 bg-teal/10 px-3 py-2">
                                  <p className="text-sm text-milk/70">সঠিক উত্তর</p>
                                  <p className="mt-1 text-base font-medium text-milk">{correctOption?.label ?? "উত্তর পাওয়া যায়নি"}</p>
                                </div>
                              ) : null}
                            </div>
                          </Card>
                        );
                      })
                    )}
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
        </section>
      </div>
    );
  }

  if (!question) {
    return <WishUnavailable kind="missing" />;
  }

  const questionHeadingId = "friend-question-" + question.id;

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex items-center justify-between gap-3">
        <p className="font-heading text-lg leading-none text-milk sm:text-xl">উইশ বক্স ২০২৭</p>
        <p className="text-base leading-none text-milk/70">
          প্রশ্ন {toBanglaNumber(current + 1)}/{toBanglaNumber(totalQuestions)}
        </p>
      </header>

      <section className="mt-2 flex flex-1 flex-col sm:mt-4" aria-labelledby={current === 0 ? "friend-greeting-heading" : questionHeadingId}>
        {current === 0 ? (
          <header className="flex flex-col gap-1">
            <p className="text-sm font-semibold text-marigold sm:text-base">তোমার জন্য একটা উইশ!</p>
            <h1
              id="friend-greeting-heading"
              className="font-heading text-[1.65rem] leading-tight text-milk sm:text-[2rem]"
            >
              <span className="text-marigold">{wish.creatorName}</span> তোমার জন্য একটা নিউ ইয়ার উইশ পাঠিয়েছে!
            </h1>
            <p className="text-sm leading-relaxed text-milk/75 sm:text-base">
              {toBanglaNumber(totalQuestions)}টা প্রশ্নের উত্তর দাও — তারপর উপহার খুলবে।
            </p>
          </header>
        ) : (
          <h1 id="friend-greeting-heading" className="sr-only">বন্ধুর প্রশ্নের উত্তর দাও</h1>
        )}

        <div
          className="mt-3"
          role="progressbar"
          aria-label="কুইজের অগ্রগতি"
          aria-valuemin={1}
          aria-valuemax={totalQuestions}
          aria-valuenow={current + 1}
          aria-valuetext={"প্রশ্ন " + toBanglaNumber(current + 1) + " / " + toBanglaNumber(totalQuestions)}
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

          <div role="group" aria-labelledby={questionHeadingId} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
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
                  <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold", chosen ? "border-teal bg-teal text-night" : "border-milk/35 bg-transparent text-transparent")} aria-hidden>✓</span>
                  <span className="min-w-0 flex-1 break-words">{option.label}</span>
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
            {isLast ? (submitting ? "যাচাই করা হচ্ছে..." : "উত্তর জমা দাও") : "পরের প্রশ্ন"}
          </Button>
        </div>
        {submitting ? (
          <p role="status" className="mt-3 text-center text-base leading-snug text-milk/70">
            উত্তর যাচাই করা হচ্ছে...
          </p>
        ) : null}
      </section>
    </div>
  );
}
