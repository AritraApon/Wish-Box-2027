import Link from "next/link";
import { buttonClassName } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";

export type WishUnavailableKind = "missing" | "error";

export type WishUnavailableProps = {
  kind: WishUnavailableKind;
  /** Where "try again" points for the temporary error state. */
  retryHref?: string;
  className?: string;
};

/** Friendly Bangla page for missing, expired or temporarily unreachable boxes. */
export function WishUnavailable({ kind, retryHref, className }: WishUnavailableProps) {
  const isMissing = kind === "missing";

  return (
    <div className={cn("flex flex-1 flex-col", className)}>
      <header className="flex items-center justify-between gap-3">
        <p className="font-heading text-xl leading-none text-milk">উইশ বক্স ২০২৭</p>
      </header>

      <section
        className="mt-6 flex flex-1 flex-col gap-6"
        aria-labelledby="wish-unavailable-heading"
      >
        <Card className="flex flex-col gap-3">
          <p className="text-base font-semibold text-marigold">
            {isMissing ? "বক্সটা পাওয়া যায়নি" : "একটু সমস্যা হয়েছে"}
          </p>
          <h1
            id="wish-unavailable-heading"
            tabIndex={-1}
            className="font-heading text-[2rem] leading-tight text-milk outline-none"
          >
            {isMissing ? "বক্সটা খুঁজে পাওয়া গেল না" : "বক্সটা এখন খোলা যাচ্ছে না"}
          </h1>
          <p className="text-base leading-relaxed text-milk/80">
            {isMissing
              ? "হয়তো লিংকটা ভুল, নয়তো সময় শেষ হয়ে বক্সটা মুছে গেছে। চিন্তা নেই—তুমি নিজের একটা উইশ বক্স বানিয়ে বন্ধুকে পাঠাতে পারো।"
              : "আমাদের দিকে একটু সমস্যা হয়েছে। একটু পরে আবার চেষ্টা করো।"}
          </p>
        </Card>

        <div className="mt-auto flex flex-col gap-3 pt-1">
          {!isMissing && retryHref ? (
            <a
              href={retryHref}
              className={buttonClassName({ variant: "secondary", size: "lg", fullWidth: true })}
            >
              আবার চেষ্টা করো
            </a>
          ) : null}
          <Link href="/" className={buttonClassName({ size: "lg", fullWidth: true })}>
            নিজের উইশ বক্স বানাও
          </Link>
        </div>
      </section>
    </div>
  );
}
