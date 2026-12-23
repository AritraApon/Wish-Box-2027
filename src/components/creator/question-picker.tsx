"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import {
  QUESTION_CATEGORIES,
  getQuestionById,
  getQuestionsByCategory,
  type QuestionAnswer,
  type QuestionCategoryId,
} from "@/lib/questions";
import { QUESTION_COUNT, WISH_LIMITS, normalizeSingleLine, toBanglaNumber } from "@/lib/wish";
import { playSound } from "@/lib/sounds";

export type CustomOptionDraft = { questionId: string; label: string };

export type QuestionPickerProps = {
  answers: readonly QuestionAnswer[];
  customOptions: readonly CustomOptionDraft[];
  activeCategory: QuestionCategoryId;
  activeQuestionId: string | null;
  onCategoryChange: (category: QuestionCategoryId) => void;
  onActivateQuestion: (questionId: string | null) => void;
  onAnswer: (questionId: string, answerIndex: number) => void;
  onRemove: (questionId: string) => void;
  onChangeQuestion: (questionId: string) => void;
  onSetCustomOption: (questionId: string, label: string) => void;
};

const CATEGORY_STYLES: Record<
  QuestionCategoryId,
  {
    bar: string;
    activeBar: string;
    dot: string;
    activeDot: string;
    activeDotInner: string;
    idle: string;
    hover: string;
    active: string;
    activeText: string;
    glow: string;
    ring: string;
  }
> = {
  preference: {
    bar: "bg-marigold/55",
    activeBar: "bg-marigold",
    dot: "border-marigold/35 bg-transparent",
    activeDot: "border-marigold bg-marigold/15",
    activeDotInner: "bg-marigold",
    idle: "border-marigold/15 bg-night/45",
    hover: "hover:border-marigold/40 hover:bg-marigold/[0.05]",
    active:
      "border-marigold/80 bg-marigold/[0.12] shadow-[0_0_0_1px_rgba(255,182,39,0.16),0_10px_24px_rgba(27,17,71,0.35)]",
    activeText: "text-marigold",
    glow: "bg-marigold/25",
    ring: "focus-visible:outline-marigold",
  },
  sports: {
    bar: "bg-teal/55",
    activeBar: "bg-teal",
    dot: "border-teal/35 bg-transparent",
    activeDot: "border-teal bg-teal/15",
    activeDotInner: "bg-teal",
    idle: "border-teal/15 bg-night/45",
    hover: "hover:border-teal/40 hover:bg-teal/[0.05]",
    active:
      "border-teal/80 bg-teal/[0.10] shadow-[0_0_0_1px_rgba(46,230,197,0.16),0_10px_24px_rgba(27,17,71,0.35)]",
    activeText: "text-teal",
    glow: "bg-teal/25",
    ring: "focus-visible:outline-teal",
  },
  food: {
    bar: "bg-rani/55",
    activeBar: "bg-rani",
    dot: "border-rani/35 bg-transparent",
    activeDot: "border-rani bg-rani/15",
    activeDotInner: "bg-rani",
    idle: "border-rani/15 bg-night/45",
    hover: "hover:border-rani/40 hover:bg-rani/[0.05]",
    active:
      "border-rani/75 bg-rani/[0.10] shadow-[0_0_0_1px_rgba(255,61,129,0.16),0_10px_24px_rgba(27,17,71,0.35)]",
    activeText: "text-[#FF7AAA]",
    glow: "bg-rani/25",
    ring: "focus-visible:outline-rani",
  },
  personal: {
    bar: "bg-[#B59CFF]/55",
    activeBar: "bg-[#B59CFF]",
    dot: "border-[#B59CFF]/35 bg-transparent",
    activeDot: "border-[#B59CFF] bg-[#B59CFF]/15",
    activeDotInner: "bg-[#B59CFF]",
    idle: "border-[#B59CFF]/15 bg-night/45",
    hover: "hover:border-[#B59CFF]/40 hover:bg-[#B59CFF]/[0.05]",
    active:
      "border-[#B59CFF]/75 bg-[#B59CFF]/[0.10] shadow-[0_0_0_1px_rgba(181,156,255,0.16),0_10px_24px_rgba(27,17,71,0.35)]",
    activeText: "text-[#CDB8FF]",
    glow: "bg-[#B59CFF]/25",
    ring: "focus-visible:outline-[#B59CFF]",
  },
};

export function QuestionPicker({
  answers,
  customOptions,
  activeCategory,
  activeQuestionId,
  onCategoryChange,
  onActivateQuestion,
  onAnswer,
  onRemove,
  onChangeQuestion,
  onSetCustomOption,
}: QuestionPickerProps) {
  const [limitNotice, setLimitNotice] = useState<string | null>(null);
  const [focusTick, setFocusTick] = useState(0);
  const [customDrafts, setCustomDrafts] = useState<Record<string, string>>({});
  const [customEditorOpen, setCustomEditorOpen] = useState<Record<string, boolean>>({});
  const [customError, setCustomError] = useState<Record<string, string | null>>({});
  const pendingFocusRef = useRef<string | null>(null);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // After "বদলাও" in the summary, open the right category/card and bring it into view.
  useEffect(() => {
    if (focusTick === 0) return;
    const questionId = pendingFocusRef.current;
    if (!questionId) return;
    pendingFocusRef.current = null;
    const card = cardRefs.current[questionId];
    if (!card) return;
    card.scrollIntoView({ block: "center" });
    card.querySelector<HTMLButtonElement>("button[data-question-toggle]")?.focus({ preventScroll: true });
  }, [focusTick]);

  const answerByQuestionId = new Map(answers.map((answer) => [answer.questionId, answer.answerIndex]));
  const customByQuestionId = new Map(customOptions.map((item) => [item.questionId, item.label]));
  const isComplete = answers.length === QUESTION_COUNT;
  const categoryQuestions = getQuestionsByCategory(activeCategory);

  function chooseCategory(category: QuestionCategoryId) {
    if (category === activeCategory) return;
    playSound("question");
    setLimitNotice(null);
    onCategoryChange(category);
  }

  function toggleQuestion(questionId: string) {
    if (activeQuestionId === questionId) {
      onActivateQuestion(null);
      return;
    }
    const isSelected = answerByQuestionId.has(questionId);
    if (!isSelected && answers.length >= QUESTION_COUNT) {
      playSound("wrong");
      setLimitNotice(`${toBanglaNumber(QUESTION_COUNT)}টা প্রশ্ন বাছা হয়ে গেছে। অন্য প্রশ্ন বাছতে চাইলে আগে একটা বাদ দাও।`);
      return;
    }
    playSound("question");
    setLimitNotice(null);
    onActivateQuestion(questionId);
  }

  function chooseOption(questionId: string, optionIndex: number) {
    playSound("select");
    // Collapse the card right away; the header and summary show the chosen answer.
    onAnswer(questionId, optionIndex);
    setLimitNotice(null);
    onActivateQuestion(null);
  }

  function handleRemove(questionId: string) {
    setLimitNotice(null);
    onRemove(questionId);
    if (activeQuestionId === questionId) onActivateQuestion(null);
  }

  function handleChange(questionId: string) {
    setLimitNotice(null);
    pendingFocusRef.current = questionId;
    onChangeQuestion(questionId);
    setFocusTick((tick) => tick + 1);
  }

  function openCustomEditor(questionId: string) {
    setCustomEditorOpen((prev) => ({ ...prev, [questionId]: true }));
    setCustomError((prev) => ({ ...prev, [questionId]: null }));
    setCustomDrafts((prev) => ({ ...prev, [questionId]: prev[questionId] ?? customByQuestionId.get(questionId) ?? "" }));
  }

  function saveCustomOption(questionId: string) {
    const question = getQuestionById(questionId);
    if (!question) return;
    const label = normalizeSingleLine(customDrafts[questionId] ?? "");
    if (!label) {
      setCustomError((prev) => ({ ...prev, [questionId]: "একটা অপশন লেখো।" }));
      return;
    }
    if (label.length > WISH_LIMITS.customOption) {
      setCustomError((prev) => ({ ...prev, [questionId]: `সর্বোচ্চ ${toBanglaNumber(WISH_LIMITS.customOption)} অক্ষর লেখা যাবে।` }));
      return;
    }
    const normalized = label.toLocaleLowerCase("bn");
    const duplicate = question.options.some((option) => option.label.trim().toLocaleLowerCase("bn") === normalized);
    if (duplicate) {
      setCustomError((prev) => ({ ...prev, [questionId]: "এই অপশনটা আগেই আছে।" }));
      return;
    }
    onSetCustomOption(questionId, label);
    setCustomError((prev) => ({ ...prev, [questionId]: null }));
    setCustomEditorOpen((prev) => ({ ...prev, [questionId]: false }));
    // Select the custom option (appended at the end).
    chooseOption(questionId, question.options.length);
  }

  function getOptionLabel(questionId: string, optionIndex: number): string | null {
    const question = getQuestionById(questionId);
    if (!question) return null;
    const base = question.options[optionIndex];
    if (base) return base.label;
    const customLabel = customByQuestionId.get(questionId);
    if (customLabel && optionIndex === question.options.length) return customLabel;
    return null;
  }

  return (
    <>
      <section aria-labelledby="selected-questions-heading" className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="selected-questions-heading" className="font-heading text-xl leading-tight text-milk">
            তোমার বাছাই
          </h2>
          <p
            aria-live="polite"
            className={cn(
              "rounded-full border px-3 py-1.5 text-base font-semibold leading-none",
              isComplete
                ? "border-teal/50 bg-teal/10 text-teal"
                : "border-marigold/40 bg-marigold/10 text-marigold",
            )}
          >
            {toBanglaNumber(answers.length)}/{toBanglaNumber(QUESTION_COUNT)} বাছা হয়েছে
          </p>
        </div>

        <p className="text-sm leading-relaxed text-milk/70">
          ঠিক {toBanglaNumber(QUESTION_COUNT)}টা প্রশ্ন বাছো এবং প্রতিটির সঠিক উত্তর দাও।
        </p>

        {answers.length === 0 ? (
          <p className="text-base leading-relaxed text-milk/70">
            নিচ থেকে প্রশ্ন বাছলে সেগুলো এখানে জমা হবে।
          </p>
        ) : (
          <ol className="flex flex-col gap-2.5">
            {answers.map((answer, index) => {
              const question = getQuestionById(answer.questionId);
              const selectedLabel = question ? getOptionLabel(answer.questionId, answer.answerIndex) : null;
              if (!question || !selectedLabel) return null;

              return (
                <li key={answer.questionId} className="rounded-2xl border border-teal/30 bg-teal/5 p-3">
                  <div className="flex items-start gap-2.5">
                    <span
                      aria-hidden
                      className="flex size-7 shrink-0 items-center justify-center rounded-full bg-teal/20 font-heading text-base leading-none text-teal"
                    >
                      {toBanglaNumber(index + 1)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-base font-semibold leading-snug text-milk">
                        {question.text}
                      </p>
                      <p className="mt-1 break-words text-base leading-snug text-teal">
                        উত্তর: {selectedLabel}
                      </p>
                    </div>
                  </div>
                  <div className="mt-2.5 flex gap-2">
                    <Button
                      variant="secondary"
                      className="min-h-12 flex-1 px-3 py-2 text-base"
                      onClick={() => handleChange(question.id)}
                      aria-label={`${question.text} — উত্তর বদলাও`}
                    >
                      বদলাও
                    </Button>
                    <Button
                      variant="secondary"
                      className="min-h-12 flex-1 px-3 py-2 text-base"
                      onClick={() => handleRemove(question.id)}
                      aria-label={`${question.text} — বাদ দাও`}
                    >
                      বাদ দাও
                    </Button>
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        {limitNotice ? (
          <p
            role="status"
            className="rounded-xl border border-marigold/40 bg-marigold/10 px-3 py-2.5 text-base leading-snug text-marigold"
          >
            {limitNotice}
          </p>
        ) : null}
      </section>

      <div role="group" aria-label="প্রশ্নের ক্যাটাগরি" className="grid grid-cols-2 gap-2.5">
        {QUESTION_CATEGORIES.map((category) => {
          const isActive = category.id === activeCategory;
          const style = CATEGORY_STYLES[category.id];
          return (
            <button
              key={category.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => chooseCategory(category.id)}
              className={cn(
                "group relative flex min-h-[72px] w-full flex-col items-start justify-center overflow-hidden rounded-2xl border-2 px-3.5 py-3 text-left",
                "transition-all duration-200 motion-reduce:transition-none",
                "active:translate-y-[1px] motion-reduce:active:translate-y-0",
                "focus-visible:outline-3 focus-visible:outline-offset-[3px]",
                isActive ? style.active : cn(style.idle, style.hover),
                style.ring,
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "pointer-events-none absolute -bottom-4 -right-4 size-16 rounded-full blur-xl transition-opacity duration-200 motion-reduce:transition-none",
                  isActive ? "opacity-100" : "opacity-0 group-hover:opacity-60",
                  style.glow,
                )}
              />
              <span
                aria-hidden
                className={cn(
                  "absolute left-3.5 top-3 h-1.5 w-8 rounded-full transition-all duration-200 motion-reduce:transition-none",
                  isActive ? style.activeBar : style.bar,
                )}
              />
              <span
                aria-hidden
                className={cn(
                  "absolute right-3 top-3 flex size-4 items-center justify-center rounded-full border-2 transition-all duration-200 motion-reduce:transition-none",
                  isActive ? style.activeDot : style.dot,
                )}
              >
                {isActive ? <span className={cn("size-1.5 rounded-full", style.activeDotInner)} /> : null}
              </span>
              <span
                className={cn(
                  "mt-3 block font-heading text-[1.05rem] font-semibold leading-tight sm:text-[1.1rem]",
                  "transition-colors duration-200 motion-reduce:transition-none",
                  isActive ? style.activeText : "text-milk",
                )}
              >
                {category.label}
              </span>
            </button>
          );
        })}
      </div>

      <div
        className="flex flex-col gap-2.5"
        aria-label={`${toBanglaNumber(categoryQuestions.length)}টা প্রশ্ন`}
      >
        {categoryQuestions.map((question) => {
          const isSelected = answerByQuestionId.has(question.id);
          const selectedAnswerIndex = answerByQuestionId.get(question.id);
          const selectedLabel =
            selectedAnswerIndex !== undefined ? getOptionLabel(question.id, selectedAnswerIndex) : undefined;
          const isActive = activeQuestionId === question.id;
          const panelId = `answer-panel-${question.id}`;
          const toggleId = `question-toggle-${question.id}`;
          const customLabel = customByQuestionId.get(question.id);
          const customOpen = customEditorOpen[question.id] === true;
          const customDraft = customDrafts[question.id] ?? customLabel ?? "";

          return (
            <div
              key={question.id}
              ref={(node) => {
                cardRefs.current[question.id] = node;
              }}
              data-question-card={question.id}
              className={cn(
                "rounded-2xl border-2 transition-colors duration-150 motion-reduce:transition-none",
                isActive
                  ? "border-marigold bg-night/65"
                  : isSelected
                    ? "border-teal/55 bg-teal/5"
                    : "border-milk/15 bg-night/45",
              )}
            >
              <button
                type="button"
                id={toggleId}
                data-question-toggle=""
                aria-expanded={isActive}
                aria-controls={panelId}
                onClick={() => toggleQuestion(question.id)}
                className="flex min-h-12 w-full items-start justify-between gap-3 rounded-2xl px-4 py-3 text-start"
              >
                <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <span className="break-words text-base font-semibold leading-snug text-milk">
                    {question.text}
                  </span>
                  {selectedLabel && !isActive ? (
                    <span className="break-words text-base leading-snug text-teal">
                      উত্তর: {selectedLabel} <span className="text-milk/70">· বাছা হয়েছে</span>
                    </span>
                  ) : null}
                </span>
                <span
                  aria-hidden
                  className={cn(
                    "mt-0.5 shrink-0 text-xl leading-none text-milk/70 transition-transform duration-150 motion-reduce:transition-none",
                    isActive && "rotate-180",
                  )}
                >
                  ▾
                </span>
              </button>

              {isActive ? (
                <div
                  id={panelId}
                  role="group"
                  aria-labelledby={toggleId}
                  className="border-t border-milk/10 px-3 pb-3 pt-2.5"
                >
                  <p className="px-1 pb-2 text-base leading-snug text-milk/75">
                    তোমার সঠিক উত্তর কোনটা?
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {question.options.map((option, optionIndex) => {
                      const chosen = selectedAnswerIndex === optionIndex;
                      return (
                        <button
                          key={optionIndex}
                          type="button"
                          aria-pressed={chosen}
                          onClick={() => chooseOption(question.id, optionIndex)}
                          className={cn(
                            "flex min-h-12 items-center gap-3 rounded-xl border-2 px-3 py-3 text-start text-base font-medium leading-snug",
                            "transition-colors duration-150 motion-reduce:transition-none",
                            chosen
                              ? "border-teal bg-teal/15 text-milk"
                              : "border-milk/20 bg-night/50 text-milk hover:border-milk/40",
                          )}
                        >
                          <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-full border-2", chosen ? "border-teal bg-teal text-night" : "border-milk/35 bg-transparent")} aria-hidden>
                            {chosen ? "✓" : ""}
                          </span>
                          <span className="min-w-0 flex-1 break-words">{option.label}</span>
                        </button>
                      );
                    })}

                    {customLabel ? (
                      <button
                        type="button"
                        aria-pressed={selectedAnswerIndex === question.options.length}
                        onClick={() => chooseOption(question.id, question.options.length)}
                        className={cn(
                          "flex min-h-12 items-center gap-3 rounded-xl border-2 px-3 py-3 text-start text-base font-medium leading-snug",
                          "transition-colors duration-150 motion-reduce:transition-none",
                          selectedAnswerIndex === question.options.length
                            ? "border-teal bg-teal/15 text-milk"
                            : "border-milk/20 bg-night/50 text-milk hover:border-milk/40",
                        )}
                      >
                        <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-full border-2", selectedAnswerIndex === question.options.length ? "border-teal bg-teal text-night" : "border-milk/35 bg-transparent")} aria-hidden>
                          {selectedAnswerIndex === question.options.length ? "✓" : ""}
                        </span>
                        <span className="min-w-0 flex-1 break-words">{customLabel}</span>
                      </button>
                    ) : null}
                  </div>

                  <div className="mt-3">
                    {!customOpen ? (
                      <button
                        type="button"
                        onClick={() => openCustomEditor(question.id)}
                        className="min-h-11 w-full rounded-xl border-2 border-dashed border-marigold/40 bg-marigold/5 px-3 py-2 text-start text-base font-medium text-marigold hover:border-marigold/70"
                      >
                        + নিজের অপশন যোগ করো
                      </button>
                    ) : (
                      <div className="rounded-xl border border-milk/15 bg-night/40 p-3">
                        <label htmlFor={`custom-option-${question.id}`} className="block text-sm font-medium text-milk/80">
                          নিজের অপশন
                        </label>
                        <div className="mt-2 flex gap-2">
                          <input
                            id={`custom-option-${question.id}`}
                            type="text"
                            value={customDraft}
                            onChange={(e) => setCustomDrafts((prev) => ({ ...prev, [question.id]: e.target.value }))}
                            maxLength={WISH_LIMITS.customOption}
                            className="min-h-12 min-w-0 flex-1 rounded-xl border-2 border-milk/20 bg-night/70 px-3 py-2 text-base text-milk placeholder:text-milk/35 focus:border-marigold focus:outline-none"
                            placeholder="যেমন: বেগুনি"
                          />
                          <Button
                            variant="secondary"
                            className="min-h-12 px-3 py-2 text-base"
                            onClick={() => saveCustomOption(question.id)}
                          >
                            যোগ করো
                          </Button>
                        </div>
                        {customError[question.id] ? (
                          <p className="mt-2 text-sm text-rani-soft">{customError[question.id]}</p>
                        ) : null}
                      </div>
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </>
  );
}
