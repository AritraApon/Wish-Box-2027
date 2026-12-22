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
import { QUESTION_COUNT, toBanglaNumber } from "@/lib/wish";
import { playSound } from "@/lib/sounds";

export type QuestionPickerProps = {
  answers: readonly QuestionAnswer[];
  activeCategory: QuestionCategoryId;
  activeQuestionId: string | null;
  onCategoryChange: (category: QuestionCategoryId) => void;
  onActivateQuestion: (questionId: string | null) => void;
  onAnswer: (questionId: string, answerIndex: number) => void;
  onRemove: (questionId: string) => void;
  onChangeQuestion: (questionId: string) => void;
};

export function QuestionPicker({
  answers,
  activeCategory,
  activeQuestionId,
  onCategoryChange,
  onActivateQuestion,
  onAnswer,
  onRemove,
  onChangeQuestion,
}: QuestionPickerProps) {
  const [limitNotice, setLimitNotice] = useState<string | null>(null);
  const [focusTick, setFocusTick] = useState(0);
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

        {answers.length === 0 ? (
          <p className="text-base leading-relaxed text-milk/70">
            নিচ থেকে প্রশ্ন বাছলে সেগুলো এখানে জমা হবে।
          </p>
        ) : (
          <ol className="flex flex-col gap-2.5">
            {answers.map((answer, index) => {
              const question = getQuestionById(answer.questionId);
              const selectedOption = question?.options[answer.answerIndex];
              if (!question || !selectedOption) return null;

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
                        <span aria-hidden>{selectedOption.emoji}</span> {selectedOption.label}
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

      <div role="group" aria-label="প্রশ্নের ক্যাটাগরি" className="grid grid-cols-2 gap-2">
        {QUESTION_CATEGORIES.map((category) => {
          const isActive = category.id === activeCategory;
          return (
            <button
              key={category.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => chooseCategory(category.id)}
              className={cn(
                "flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 px-2 py-2.5 text-base font-semibold leading-none",
                "transition-colors duration-150 motion-reduce:transition-none",
                "focus-visible:outline-3 focus-visible:outline-offset-[3px]",
                isActive
                  ? "border-marigold bg-marigold text-night focus-visible:outline-milk"
                  : "border-milk/20 bg-night/50 text-milk hover:border-milk/40 focus-visible:outline-marigold",
              )}
            >
              <span aria-hidden className="text-lg leading-none">
                {category.emoji}
              </span>
              <span>{category.label}</span>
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
          const selectedOption =
            selectedAnswerIndex !== undefined ? question.options[selectedAnswerIndex] : undefined;
          const isActive = activeQuestionId === question.id;
          const panelId = `answer-panel-${question.id}`;
          const toggleId = `question-toggle-${question.id}`;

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
                  {selectedOption && !isActive ? (
                    <span className="break-words text-base leading-snug text-teal">
                      <span aria-hidden>{selectedOption.emoji}</span> {selectedOption.label}
                      <span className="text-milk/70"> · বাছা হয়েছে ✓</span>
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
                  <div className="grid grid-cols-2 gap-2">
                    {question.options.map((option, optionIndex) => {
                      const chosen = selectedAnswerIndex === optionIndex;
                      return (
                        <button
                          key={optionIndex}
                          type="button"
                          aria-pressed={chosen}
                          onClick={() => chooseOption(question.id, optionIndex)}
                          className={cn(
                            "flex min-h-12 items-center gap-2 rounded-xl border-2 px-3 py-2.5 text-start text-base font-medium leading-snug",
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
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </>
  );
}
