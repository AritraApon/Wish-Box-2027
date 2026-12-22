import type { TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type TextareaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id"> & {
  id: string;
  label: string;
  hint?: string;
  error?: string;
};

export function Textarea({ id, label, hint, error, className, rows = 4, ...props }: TextareaProps) {
  // The error replaces the hint, so only the visible message is referenced.
  const hintId = hint && !error ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("flex w-full flex-col gap-2", className)}>
      <label htmlFor={id} className="text-base font-semibold leading-snug text-milk">
        {label}
      </label>
      <textarea
        id={id}
        rows={rows}
        {...props}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          "min-h-28 w-full resize-y rounded-2xl border-2 bg-night/60 px-4 py-3 text-base leading-relaxed text-milk",
          "placeholder:text-milk/55",
          "transition-colors duration-150 motion-reduce:transition-none",
          "hover:border-milk/35",
          "focus-visible:outline-3 focus-visible:outline-offset-2",
          "disabled:cursor-not-allowed disabled:opacity-50",
          error
            ? "border-rani focus-visible:outline-rani"
            : "border-milk/20 focus-visible:outline-marigold",
        )}
      />
      {error ? (
        <p id={errorId} role="alert" className="text-base font-medium leading-snug text-rani-soft">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-base leading-snug text-milk/70">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
