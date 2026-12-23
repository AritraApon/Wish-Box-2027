import { CARD_DESIGNS, isCardDesignId, type CardDesignId } from "@/lib/cards";
import { cn } from "@/lib/cn";

export type RevealCardProps = {
  designId: string;
  creatorName: string;
  message: string;
  className?: string;
};

type SignatureProps = {
  creatorName: string;
  message: string;
  messageClassName: string;
  captionClassName: string;
  nameClassName: string;
  dividerClassName: string;
};

function CardBody({
  creatorName,
  message,
  messageClassName,
  captionClassName,
  nameClassName,
  dividerClassName,
}: SignatureProps) {
  return (
    <div className="relative flex w-full flex-col items-center gap-3 sm:gap-4">
      <div aria-hidden className={cn("h-1 w-14 rounded-full sm:w-16", dividerClassName)} />
      <p className={cn("w-full break-words text-base leading-relaxed sm:text-lg", messageClassName)}>{message}</p>
      <div className="flex w-full flex-col items-center gap-0.5">
        <span className={cn("text-sm leading-snug sm:text-base", captionClassName)}>উইশ পাঠিয়েছে</span>
        <span className={cn("max-w-full break-words font-heading text-xl leading-tight", nameClassName)}>
          {creatorName}
        </span>
      </div>
    </div>
  );
}

/** Shared festive card: the greeting, the creator's wish and their name. */
export function RevealCard({ designId, creatorName, message, className }: RevealCardProps) {
  const resolvedId: CardDesignId = isCardDesignId(designId) ? designId : CARD_DESIGNS[0].id;

  if (resolvedId === "rickshaw-art") {
    return (
      <div
        data-card-design={resolvedId}
        className={cn(
          "relative isolate w-full overflow-hidden rounded-[1.75rem] border-2 border-rani/70 bg-card text-center shadow-[0_12px_30px_rgba(8,4,28,0.45)]",
          className,
        )}
      >
        <div
          aria-hidden
          className="h-3 w-full bg-[repeating-linear-gradient(90deg,var(--color-rani)_0_16px,var(--color-marigold)_16px_32px,var(--color-teal)_32px_48px)]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle,var(--color-teal)_1.5px,transparent_2px)] bg-[length:22px_22px] opacity-10"
        />
        <div className="relative flex w-full flex-col items-center gap-3 px-4 py-6 sm:gap-4 sm:px-5 sm:py-7">
          <p className="font-heading text-[2rem] leading-[1.12] text-marigold [text-shadow:3px_3px_0_var(--color-rani)] sm:text-[2.45rem]">
            শুভ নববর্ষ ২০২৭
          </p>
          <div aria-hidden className="flex items-center gap-2">
            <span className="size-2 rotate-45 bg-rani" />
            <span className="size-2.5 rotate-45 bg-marigold" />
            <span className="size-2 rotate-45 bg-teal" />
          </div>
          <CardBody
            creatorName={creatorName}
            message={message}
            dividerClassName="bg-rani/70"
            messageClassName="text-milk"
            captionClassName="text-milk/70"
            nameClassName="text-marigold"
          />
        </div>
        <div
          aria-hidden
          className="h-3 w-full bg-[repeating-linear-gradient(90deg,var(--color-teal)_0_16px,var(--color-marigold)_16px_32px,var(--color-rani)_32px_48px)]"
        />
      </div>
    );
  }

  if (resolvedId === "star-night") {
    return (
      <div
        data-card-design={resolvedId}
        className={cn(
          "relative isolate w-full overflow-hidden rounded-[1.75rem] border-2 border-teal/55 bg-[linear-gradient(155deg,#1b1147_0%,#2a1c66_58%,#1b1147_100%)] text-center shadow-[0_12px_30px_rgba(8,4,28,0.45)]",
          className,
        )}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_20%_25%,rgba(255,248,255,0.9)_0_1.2px,transparent_1.8px),radial-gradient(circle_at_75%_15%,rgba(46,230,197,0.9)_0_1.3px,transparent_1.8px),radial-gradient(circle_at_55%_75%,rgba(255,182,39,0.85)_0_1px,transparent_1.6px)] bg-[length:110px_110px] opacity-70"
        />
        <span aria-hidden className="pointer-events-none absolute left-5 top-5 text-xl leading-none text-teal">
          ✦
        </span>
        <span aria-hidden className="pointer-events-none absolute right-5 top-5 text-base leading-none text-marigold">
          ✦
        </span>
        <span aria-hidden className="pointer-events-none absolute bottom-6 left-8 text-base leading-none text-milk/70">
          ✦
        </span>
        <div className="relative flex w-full flex-col items-center gap-3 px-4 py-6 sm:gap-4 sm:px-5 sm:py-8">
          <p className="font-heading text-[2rem] leading-[1.12] text-milk sm:text-[2.45rem]">
            শুভ নববর্ষ{" "}
            <span className="text-teal">২০২৭</span>
          </p>
          <CardBody
            creatorName={creatorName}
            message={message}
            dividerClassName="bg-teal/70"
            messageClassName="text-milk/95"
            captionClassName="text-milk/65"
            nameClassName="text-teal"
          />
        </div>
      </div>
    );
  }

  // lantern-glow (default)
  return (
    <div
      data-card-design={resolvedId}
      className={cn(
        "relative isolate w-full overflow-hidden rounded-[1.75rem] border-2 border-marigold/45 bg-night text-center shadow-[0_12px_30px_rgba(8,4,28,0.45)]",
        className,
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(90%_60%_at_50%_0%,rgba(255,182,39,0.36),transparent_65%),radial-gradient(70%_50%_at_50%_100%,rgba(255,61,129,0.22),transparent_70%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute left-5 top-4 h-9 w-6 rounded-[50%_50%_36%_36%/58%_58%_42%_42%] bg-[radial-gradient(85%_78%_at_50%_78%,#fff6d6_0%,#ffd566_28%,#ffb627_56%,#f78e3f_82%,#e36a68_100%)] shadow-[0_0_14px_3px_rgba(255,182,39,0.35)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute right-5 top-5 h-11 w-8 rounded-[50%_50%_36%_36%/58%_58%_42%_42%] bg-[radial-gradient(85%_78%_at_50%_78%,#fff6d6_0%,#ffd566_28%,#ffb627_56%,#f78e3f_82%,#e36a68_100%)] shadow-[0_0_16px_4px_rgba(255,182,39,0.35)]"
      />
      <span aria-hidden className="pointer-events-none absolute bottom-8 left-8 text-base leading-none text-milk/50">
        ✦
      </span>
      <span aria-hidden className="pointer-events-none absolute bottom-16 right-7 text-base leading-none text-marigold/70">
        ✦
      </span>
      <div className="relative flex w-full flex-col items-center gap-3 px-4 pb-7 pt-16 sm:gap-4 sm:px-5 sm:pb-9 sm:pt-20">
        <p className="font-heading text-[2rem] leading-[1.12] text-marigold drop-shadow-[0_2px_0_rgba(12,7,40,0.7)] sm:text-[2.45rem]">
          শুভ নববর্ষ ২০২৭
        </p>
        <CardBody
          creatorName={creatorName}
          message={message}
          dividerClassName="bg-marigold/70"
          messageClassName="text-milk"
          captionClassName="text-milk/70"
          nameClassName="text-marigold"
        />
      </div>
    </div>
  );
}
