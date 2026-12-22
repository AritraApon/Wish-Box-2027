"use client";

import type { ButtonHTMLAttributes, MouseEvent } from "react";
import { cn } from "@/lib/cn";
import { playSound } from "@/lib/sounds";

export type ButtonVariant = "primary" | "secondary" | "quiet";
export type ButtonSize = "md" | "lg";

const baseClasses = cn(
  "inline-flex touch-manipulation select-none items-center justify-center gap-2 rounded-2xl text-center font-sans font-semibold leading-snug",
  "transition-[translate,box-shadow,background-color,border-color,color,filter] duration-100 ease-out",
  "focus-visible:outline-3 focus-visible:outline-offset-[3px]",
  "disabled:cursor-not-allowed disabled:opacity-45 motion-reduce:transition-none",
);

// Chunky depth works for <button> and for links styled with buttonClassName.
// Disabled buttons are pinned back up so they never look pressed.
const chunkyClasses = cn(
  "shadow-chunky active:translate-y-[5px] active:shadow-chunky-pressed",
  "disabled:active:translate-y-0 disabled:active:shadow-chunky",
);

const variantClasses: Record<ButtonVariant, string> = {
  // Marigold buttons always use night-colour text.
  primary: cn(
    chunkyClasses,
    "bg-marigold text-night hover:brightness-105 active:brightness-100 focus-visible:outline-milk",
  ),
  secondary: cn(
    chunkyClasses,
    "border-2 border-milk/25 bg-card text-milk hover:border-milk/50 active:border-milk/25 focus-visible:outline-marigold",
  ),
  // Text-style action that still keeps a 48px tap target.
  quiet:
    "bg-transparent text-marigold underline decoration-marigold/50 decoration-2 underline-offset-[6px] hover:bg-marigold/10 hover:decoration-marigold focus-visible:outline-marigold",
};

const sizeClasses: Record<ButtonSize, string> = {
  md: "min-h-12 px-5 py-3 text-base", // 48px tap target
  lg: "min-h-14 px-6 py-3.5 text-lg", // 56px tap target for main CTAs
};

export type ButtonStyleOptions = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
};

/** Class names for the chunky button, so links (<a>, <Link>) can look and press identically. */
export function buttonClassName({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
}: ButtonStyleOptions = {}): string {
  return cn(baseClasses, variantClasses[variant], sizeClasses[size], fullWidth && "w-full", className);
}

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
};

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  type = "button",
  className,
  onClick,
  disabled,
  ...props
}: ButtonProps) {
  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    if (!disabled) playSound("click");
    onClick?.(event);
  }

  return (
    <button
      type={type}
      className={buttonClassName({ variant, size, fullWidth, className })}
      onClick={handleClick}
      disabled={disabled}
      {...props}
    />
  );
}
