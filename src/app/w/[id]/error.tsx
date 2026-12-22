"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function WishError({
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
      <div className="flex items-center justify-between gap-3">
        <p className="font-heading text-xl leading-none text-milk">উইশ বক্স ২০২৭</p>
      </div>
      <Card className="mt-6 flex flex-col gap-4">
        <p className="text-base font-semibold text-marigold">বাক্সটা খোলা যাচ্ছে না</p>
        <h1 className="font-heading text-[2rem] leading-tight text-milk">একটু সমস্যা হয়েছে</h1>
        <p className="text-base leading-relaxed text-milk/80">
          এই মুহূর্তে উইশ বক্সটা লোড করা যাচ্ছে না। একটু পরে আবার চেষ্টা করো।
        </p>
        <Button size="lg" fullWidth onClick={reset}>
          আবার চেষ্টা করো
        </Button>
      </Card>
    </main>
  );
}
