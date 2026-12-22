import { WishQuiz } from "@/components/reveal/wish-quiz";
import { WishUnavailable } from "@/components/reveal/wish-unavailable";
import { Card } from "@/components/ui/card";
import { SUPPORTED_QUESTION_COUNTS, toPublicWish } from "@/lib/wish";
import { loadWish } from "@/lib/wish-store";

/** Shown inside the Suspense boundary while the wish is read from Redis. */
export function WishLoading() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="flex items-center justify-between gap-3">
        <p className="font-heading text-xl leading-none text-milk">উইশ বক্স ২০২৭</p>
      </header>
      <Card className="mt-6 flex flex-col gap-3">
        <p role="status" className="text-base leading-relaxed text-milk/80">
          বক্সটা খোলা হচ্ছে… একটু অপেক্ষা করো।
        </p>
      </Card>
    </div>
  );
}

/**
 * Loads the wish on the server and hands the quiz only the public parts
 * (creator name, question text and options). Answer indexes and the wish
 * message never reach the client until the friend passes.
 */
export async function WishGate({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const loaded = await loadWish(id);

  if (loaded.status === "missing") {
    return <WishUnavailable kind="missing" />;
  }

  if (loaded.status === "unavailable") {
    return <WishUnavailable kind="error" retryHref={`/w/${id}`} />;
  }

  const wish = toPublicWish(id, loaded.record);
  const isSupportedCount = SUPPORTED_QUESTION_COUNTS.includes(
    wish.questions.length as (typeof SUPPORTED_QUESTION_COUNTS)[number],
  );
  if (!isSupportedCount) {
    return <WishUnavailable kind="missing" />;
  }

  return <WishQuiz wish={wish} />;
}
