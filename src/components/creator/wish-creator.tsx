"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { CardPicker } from "@/components/creator/card-picker";
import { QuestionPicker, type CustomOptionDraft } from "@/components/creator/question-picker";
import { SuccessScreen } from "@/components/creator/success-screen";
import { Catch2027Game } from "@/components/reveal/catch-game";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/cn";
import { DEFAULT_CARD_DESIGN_ID, type CardDesignId } from "@/lib/cards";
import {
  getQuestionById,
  type QuestionAnswer,
  type QuestionCategoryId,
} from "@/lib/questions";
import {
  QUESTION_COUNT,
  WISH_LIMITS,
  WISH_MESSAGES,
  normalizeSingleLine,
  toBanglaNumber,
  validateName,
} from "@/lib/wish";
import { playSound } from "@/lib/sounds";

const NAME_STEP = 0;
const QUESTION_STEP = 1;
const CARD_STEP = 2;
const TOTAL_STEPS = 3;

type FormStep = 0 | 1 | 2;
type Phase = "form" | "challenge-intro" | "playing" | "saving" | "share";

type Draft = {
  name: string;
  answers: QuestionAnswer[];
  customOptions: CustomOptionDraft[];
  cardDesignId: CardDesignId;
};

function createEmptyDraft(): Draft {
  return {
    name: "",
    answers: [],
    customOptions: [],
    cardDesignId: DEFAULT_CARD_DESIGN_ID,
  };
}

function focusById(id: string) {
  document.getElementById(id)?.focus();
}

function isErrorPayload(value: unknown): value is { error: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    "error" in value &&
    typeof (value as { error?: unknown }).error === "string"
  );
}

function isIdPayload(value: unknown): value is { id: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof (value as { id?: unknown }).id === "string" &&
    /^[A-Za-z0-9_-]{8}$/.test((value as { id: string }).id)
  );
}

export function WishCreator() {
  const [step, setStep] = useState<FormStep>(NAME_STEP);
  const [phase, setPhase] = useState<Phase>("form");
  const [draft, setDraft] = useState<Draft>(createEmptyDraft);
  const [activeCategory, setActiveCategory] = useState<QuestionCategoryId>("preference");
  const [activeQuestionId, setActiveQuestionId] = useState<string | null>(null);

  const [nameError, setNameError] = useState<string>();
  const [questionError, setQuestionError] = useState<string>();
  const [submitError, setSubmitError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  const [wishId, setWishId] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [challengeScore, setChallengeScore] = useState<number | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savingScore, setSavingScore] = useState(false);

  const headingRef = useRef<HTMLHeadingElement>(null);
  const previousStepRef = useRef<number>(step);
  const previousPhaseRef = useRef<Phase>(phase);

  // On step/phase change: jump to top and focus heading.
  useEffect(() => {
    if (previousStepRef.current === step && previousPhaseRef.current === phase) return;
    previousStepRef.current = step;
    previousPhaseRef.current = phase;
    window.scrollTo(0, 0);
    headingRef.current?.focus({ preventScroll: true });
  }, [step, phase]);

  const progressValue = step + 1;
  const stepLabel = `ধাপ ${toBanglaNumber(progressValue)} / ${toBanglaNumber(TOTAL_STEPS)}`;

  function updateName(value: string) {
    setDraft((current) => ({ ...current, name: value }));
    if (nameError) setNameError(undefined);
  }

  function handleCategoryChange(category: QuestionCategoryId) {
    setActiveCategory(category);
    setActiveQuestionId((current) => {
      if (!current) return null;
      const question = getQuestionById(current);
      return question && question.category === category ? current : null;
    });
    setQuestionError(undefined);
  }

  function handleActivateQuestion(questionId: string | null) {
    setActiveQuestionId(questionId);
    setQuestionError(undefined);
  }

  function handleAnswer(questionId: string, answerIndex: number) {
    setDraft((current) => {
      const exists = current.answers.some((answer) => answer.questionId === questionId);
      if (exists) {
        return {
          ...current,
          answers: current.answers.map((answer) =>
            answer.questionId === questionId ? { ...answer, answerIndex } : answer,
          ),
        };
      }
      if (current.answers.length >= QUESTION_COUNT) return current;
      return { ...current, answers: [...current.answers, { questionId, answerIndex }] };
    });
    setQuestionError(undefined);
  }

  function handleRemoveQuestion(questionId: string) {
    setDraft((current) => ({
      ...current,
      answers: current.answers.filter((answer) => answer.questionId !== questionId),
      customOptions: current.customOptions.filter((item) => item.questionId !== questionId),
    }));
    setQuestionError(undefined);
  }

  function handleChangeQuestion(questionId: string) {
    const question = getQuestionById(questionId);
    if (!question) return;
    setActiveCategory(question.category);
    setActiveQuestionId(questionId);
    setQuestionError(undefined);
  }

  function handleSetCustomOption(questionId: string, label: string) {
    setDraft((current) => {
      const next = current.customOptions.filter((item) => item.questionId !== questionId);
      next.push({ questionId, label });
      return { ...current, customOptions: next };
    });
    setQuestionError(undefined);
  }

  function handleSelectDesign(designId: CardDesignId) {
    setDraft((current) => ({ ...current, cardDesignId: designId }));
    if (submitError) setSubmitError(undefined);
  }

  function goBack() {
    if (submitting) return;
    setNameError(undefined);
    setQuestionError(undefined);
    setSubmitError(undefined);
    setStep((current) => Math.max(NAME_STEP, current - 1) as FormStep);
  }

  function getAnswerMaxIndex(questionId: string): number {
    const question = getQuestionById(questionId);
    if (!question) return -1;
    const hasCustom = draft.customOptions.some((item) => item.questionId === questionId);
    return question.options.length + (hasCustom ? 1 : 0) - 1;
  }

  async function submitWish() {
    const payload = {
      creatorName: normalizeSingleLine(draft.name),
      questionIds: draft.answers.map((answer) => answer.questionId),
      answerIndexes: draft.answers.map((answer) => answer.answerIndex),
      customOptions: draft.customOptions.filter((item) => draft.answers.some((a) => a.questionId === item.questionId)),
      cardDesignId: draft.cardDesignId,
    };

    setSubmitError(undefined);
    setSubmitting(true);
    try {
      const response = await fetch("/api/wish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        setSubmitError(
          isErrorPayload(data) && data.error
            ? data.error
            : "উইশ বক্স তৈরি করা যায়নি। একটু পরে আবার চেষ্টা করো।",
        );
        return;
      }

      if (!isIdPayload(data)) {
        setSubmitError("উইশ বক্স তৈরি করা যায়নি। একটু পরে আবার চেষ্টা করো।");
        return;
      }

      const url = `${window.location.origin}/w/${data.id}`;
      setWishId(data.id);
      setShareUrl(url);
      setPhase("challenge-intro");
      window.scrollTo(0, 0);
    } catch {
      setSubmitError("ইন্টারনেটে সমস্যা হচ্ছে। একটু পরে আবার চেষ্টা করো।");
    } finally {
      setSubmitting(false);
    }
  }

  function handleStepSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    if (step === NAME_STEP) {
      const name = normalizeSingleLine(draft.name);
      const error = validateName(name);
      if (error) {
        setNameError(error);
        focusById("creator-name");
        return;
      }
      setDraft((current) => ({ ...current, name }));
      setNameError(undefined);
      setStep(QUESTION_STEP);
      return;
    }

    if (step === QUESTION_STEP) {
      const answersValid =
        draft.answers.length === QUESTION_COUNT &&
        draft.answers.every((answer) => {
          const question = getQuestionById(answer.questionId);
          const maxIndex = getAnswerMaxIndex(answer.questionId);
          return (
            question !== undefined &&
            Number.isInteger(answer.answerIndex) &&
            answer.answerIndex >= 0 &&
            answer.answerIndex <= maxIndex
          );
        });
      if (!answersValid) {
        setQuestionError(WISH_MESSAGES.questionsCount);
        return;
      }
      setQuestionError(undefined);
      setStep(CARD_STEP);
      return;
    }

    void submitWish();
  }

  async function saveChallengeScore(score: number) {
    if (!wishId) {
      setSaveError("লিংকটা পাওয়া যায়নি। আবার চেষ্টা করো।");
      setPhase("challenge-intro");
      return;
    }
    setSavingScore(true);
    setSaveError(null);
    try {
      const response = await fetch(`/api/wish/${encodeURIComponent(wishId)}/challenge`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ score }),
      });
      const data: unknown = await response.json().catch(() => null);

      if (response.ok) {
        setChallengeScore(score);
        setPhase("share");
        playSound("correct");
        return;
      }

      // If already saved, use the saved score and continue to share.
      if (response.status === 409 && typeof (data as { score?: unknown })?.score === "number") {
        setChallengeScore((data as { score: number }).score);
        setPhase("share");
        return;
      }

      setSaveError(
        isErrorPayload(data) && data.error
          ? data.error
          : "স্কোর সেভ করা যায়নি। আবার চেষ্টা করো।",
      );
      setPhase("challenge-intro");
    } catch {
      setSaveError("ইন্টারনেটে সমস্যা হচ্ছে। স্কোরটা সেভ করতে পারিনি, আবার চেষ্টা করো।");
      setPhase("challenge-intro");
    } finally {
      setSavingScore(false);
    }
  }

  function handleChallengeDone(score: number) {
    setChallengeScore(score);
    setPhase("saving");
    void saveChallengeScore(score);
  }

  const activeActionError =
    step === QUESTION_STEP ? questionError : step === CARD_STEP ? submitError : undefined;

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex items-center justify-between gap-3">
        <p className="font-heading text-xl leading-none text-milk">উইশ বক্স ২০২৭</p>
        {phase === "form" ? <p className="text-base leading-none text-milk/70">{stepLabel}</p> : null}
      </header>

      {phase === "challenge-intro" ? (
        <section className="mt-4 flex flex-1 flex-col gap-4 sm:mt-6 sm:gap-5" aria-labelledby="creator-challenge-heading">
          <Card className="flex flex-col gap-4 text-center">
            <p className="text-base font-semibold text-marigold">শেষ ধাপ</p>
            <h1
              ref={headingRef}
              id="creator-challenge-heading"
              tabIndex={-1}
              className="font-heading text-[2rem] leading-tight text-milk outline-none"
            >
              ২০২৭ Challenge তৈরি করো! 🎮
            </h1>
            <p className="text-base leading-relaxed text-milk/85">
              বন্ধুকে চ্যালেঞ্জ দেওয়ার আগে নিজেই একবার খেলে নিজের স্কোর তৈরি করে নাও!
            </p>
            <div className="rounded-2xl border border-milk/10 bg-night/40 px-4 py-3 text-base leading-relaxed text-milk/80">
              গেমটা একবারই খেলবে। শেষ স্কোরটাই হবে তোমার চ্যালেঞ্জ স্কোর।
            </div>
            {saveError ? (
              <p role="alert" className="rounded-2xl border-2 border-rani/60 bg-rani/10 px-4 py-3 text-base font-medium leading-snug text-rani-soft">
                {saveError}
              </p>
            ) : null}
            <Button size="lg" fullWidth onClick={() => { setSaveError(null); setPhase("playing"); }}>
              গেম খেলো ও চ্যালেঞ্জ তৈরি করো
            </Button>
          </Card>
        </section>
      ) : null}

      {phase === "playing" ? (
        <section className="mt-3 flex flex-1 flex-col gap-2 sm:mt-4 sm:gap-3" aria-labelledby="creator-game-heading">
          <header className="flex flex-col gap-1">
            <p className="text-sm font-semibold text-marigold sm:text-base">তোমার চ্যালেঞ্জ স্কোর তৈরি করো</p>
            <h1
              ref={headingRef}
              id="creator-game-heading"
              tabIndex={-1}
              className="font-heading text-[1.75rem] leading-tight text-milk outline-none sm:text-[2rem]"
            >
              ২০২৭ ধরো
            </h1>
            <p className="text-sm leading-relaxed text-milk/75 sm:text-base">
              একবার খেলবে। শেষ স্কোরটাই বন্ধুদের চ্যালেঞ্জ হিসেবে সেভ হবে।
            </p>
          </header>
          <Catch2027Game creatorName={draft.name} skipIntro onDone={handleChallengeDone} />
        </section>
      ) : null}

      {phase === "saving" ? (
        <section className="mt-4 flex flex-1 flex-col gap-4 sm:mt-6" aria-labelledby="creator-saving-heading">
          <Card className="flex flex-col items-center gap-3 text-center">
            <p className="text-base font-semibold text-marigold">চ্যালেঞ্জ সেভ হচ্ছে</p>
            <h1
              ref={headingRef}
              id="creator-saving-heading"
              tabIndex={-1}
              className="font-heading text-[2rem] leading-tight text-milk outline-none"
            >
              একটুখানি অপেক্ষা করো...
            </h1>
            <p className="text-base leading-relaxed text-milk/80">
              তোমার স্কোর {toBanglaNumber(challengeScore ?? 0)} সেভ করা হচ্ছে।
            </p>
            {savingScore ? (
              <p role="status" className="text-base text-milk/70">সেভ হচ্ছে...</p>
            ) : null}
          </Card>
        </section>
      ) : null}

      {phase === "share" && shareUrl ? (
        <div className="mt-4 flex flex-1 flex-col sm:mt-6">
          <SuccessScreen url={shareUrl} challengeScore={challengeScore} />
        </div>
      ) : null}

      {phase === "form" ? (
        <>
          <div
            className="mt-4"
            role="progressbar"
            aria-label="তৈরি করার অগ্রগতি"
            aria-valuemin={1}
            aria-valuemax={TOTAL_STEPS}
            aria-valuenow={progressValue}
            aria-valuetext={stepLabel}
          >
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-milk/15">
              <div
                className="h-full rounded-full bg-marigold transition-[width] duration-300 ease-out motion-reduce:transition-none"
                style={{ width: `${(progressValue / TOTAL_STEPS) * 100}%` }}
              />
            </div>
          </div>

          <form onSubmit={handleStepSubmit} noValidate className="mt-5 flex flex-1 flex-col gap-5 sm:mt-6 sm:gap-6">
            <Card className="flex flex-col gap-5">
              {step === NAME_STEP ? (
                <>
                  <header className="flex flex-col gap-2">
                    <p className="text-base font-semibold text-marigold">শুধু একটা নাম</p>
                    <h1
                      ref={headingRef}
                      id="step-heading"
                      tabIndex={-1}
                      className="font-heading text-[2rem] leading-tight text-milk outline-none"
                    >
                      তোমার নামটা কী?
                    </h1>
                    <p className="text-base leading-relaxed text-milk/80">
                      বন্ধু তোমাকে এই নামে চিনবে।
                    </p>
                  </header>
                  <Input
                    id="creator-name"
                    name="creatorName"
                    label="তোমার নাম"
                    placeholder="যেমন: রাফি"
                    hint={`সর্বোচ্চ ${toBanglaNumber(WISH_LIMITS.name)} অক্ষর`}
                    error={nameError}
                    value={draft.name}
                    onChange={(event) => updateName(event.target.value)}
                    maxLength={WISH_LIMITS.name}
                    autoComplete="nickname"
                    enterKeyHint="next"
                  />
                </>
              ) : null}

              {step === QUESTION_STEP ? (
                <>
                  <header className="flex flex-col gap-2">
                    <p className="text-base font-semibold text-marigold">নিজের সম্পর্কে</p>
                    <h1
                      ref={headingRef}
                      id="step-heading"
                      tabIndex={-1}
                      className="font-heading text-[2rem] leading-tight text-milk outline-none"
                    >
                      {toBanglaNumber(QUESTION_COUNT)}টা প্রশ্ন বাছো
                    </h1>
                    <p className="text-base leading-relaxed text-milk/80">
                      যেকোনো ক্যাটাগরি থেকে {toBanglaNumber(QUESTION_COUNT)}টা প্রশ্ন বাছো, তারপর নিজের সঠিক উত্তরটা চাপো।
                    </p>
                  </header>
                  <QuestionPicker
                    answers={draft.answers}
                    customOptions={draft.customOptions}
                    activeCategory={activeCategory}
                    activeQuestionId={activeQuestionId}
                    onCategoryChange={handleCategoryChange}
                    onActivateQuestion={handleActivateQuestion}
                    onAnswer={handleAnswer}
                    onRemove={handleRemoveQuestion}
                    onChangeQuestion={handleChangeQuestion}
                    onSetCustomOption={handleSetCustomOption}
                  />
                </>
              ) : null}

              {step === CARD_STEP ? (
                <>
                  <header className="flex flex-col gap-2">
                    <p className="text-base font-semibold text-marigold">শেষ ধাপ</p>
                    <h1
                      ref={headingRef}
                      id="step-heading"
                      tabIndex={-1}
                      className="font-heading text-[2rem] leading-tight text-milk outline-none"
                    >
                      কার্ডের ডিজাইন বাছো
                    </h1>
                    <p className="text-base leading-relaxed text-milk/80">
                      বন্ধু বাক্স খুললে তোমার স্কোর অনুযায়ী অটোমেটিক শুভেচ্ছা এই কার্ডে দেখাবে।
                    </p>
                  </header>
                  <CardPicker
                    creatorName={draft.name}
                    message="তোমার স্কোরের জন্য একটা সুন্দর উইশ অপেক্ষা করছে।"
                    cardDesignId={draft.cardDesignId}
                    onSelectDesign={handleSelectDesign}
                  />
                </>
              ) : null}
            </Card>

            {activeActionError ? (
              <p
                role="alert"
                className="rounded-2xl border-2 border-rani/60 bg-rani/10 px-4 py-3 text-base font-medium leading-snug text-rani-soft"
              >
                {activeActionError}
              </p>
            ) : null}

            <div className={cn("flex gap-3", step > 0 && "mt-auto")}>
              {step > 0 ? (
                <Button variant="secondary" onClick={goBack} disabled={submitting}>
                  পেছনে
                </Button>
              ) : null}
              <Button
                type="submit"
                size="lg"
                fullWidth={step === NAME_STEP}
                className={step > 0 ? "flex-1" : undefined}
                disabled={submitting}
              >
                {step === CARD_STEP
                  ? submitting
                    ? "তৈরি হচ্ছে..."
                    : "উইশ বক্স তৈরি করো"
                  : "পরের ধাপ"}
              </Button>
            </div>
          </form>
        </>
      ) : null}
    </div>
  );
}
