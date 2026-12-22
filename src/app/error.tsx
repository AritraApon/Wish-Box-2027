"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex flex-1 flex-col">
      <Card className="mt-6 flex flex-col gap-4">
        <p className="text-base font-semibold text-marigold">কিছু একটা সমস্যা হয়েছে</p>
        <h1 className="font-heading text-[2rem] leading-tight text-milk">এই পেজটা এখন খুলছে না</h1>
        <p className="text-base leading-relaxed text-milk/80">
          একটু পরে আবার চেষ্টা করো। সমস্যা থাকলে পেজটা রিফ্রেশ করো।
        </p>
        <Button size="lg" fullWidth onClick={reset}>
          আবার চেষ্টা করো
        </Button>
      </Card>
    </main>
  );
}
