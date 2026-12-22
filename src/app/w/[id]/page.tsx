import { Suspense } from "react";
import { WishGate, WishLoading } from "@/components/reveal/wish-gate";

export default function WishPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="flex flex-1 flex-col">
      <Suspense fallback={<WishLoading />}>
        <WishGate params={params} />
      </Suspense>
    </main>
  );
}
