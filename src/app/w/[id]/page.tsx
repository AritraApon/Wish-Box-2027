import type { Metadata } from "next";
import { Suspense } from "react";
import { WishGate, WishLoading } from "@/components/reveal/wish-gate";
import { loadWish } from "@/lib/wish-store";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const loaded = await loadWish(id);
  const creatorName = loaded.status === "found" ? loaded.record.creatorName : "একজন বন্ধু";
  const title = `${creatorName} তোমার জন্য একটা গিফট পাঠিয়েছে`;
  const description = "উইশ বক্স ২০২৭ — বন্ধুদের কুইজ, শুভেচ্ছা আর চ্যালেঞ্জ।";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      locale: "bn_BD",
      siteName: "উইশ বক্স ২০২৭",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default function WishPage({ params }: Props) {
  return (
    <main className="flex flex-1 flex-col">
      <Suspense fallback={<WishLoading />}>
        <WishGate params={params} />
      </Suspense>
    </main>
  );
}
