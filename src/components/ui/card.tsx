import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type CardProps = HTMLAttributes<HTMLDivElement>;

export function Card({ className, ...props }: CardProps) {
  return (
    <div
      className={cn(
        "rounded-[1.75rem] border border-milk/10 bg-card p-5 shadow-[0_10px_28px_rgba(8,4,28,0.35)] sm:p-6",
        className,
      )}
      {...props}
    />
  );
}
