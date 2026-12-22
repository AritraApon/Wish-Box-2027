export type ClassValue = string | false | null | undefined;

/** Joins conditional class names. Tiny on purpose: no extra dependencies. */
export function cn(...classes: ClassValue[]): string {
  return classes.filter(Boolean).join(" ");
}
