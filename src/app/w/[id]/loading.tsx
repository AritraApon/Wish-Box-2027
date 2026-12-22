import { Card } from "@/components/ui/card";

export default function Loading() {
  return (
    <main className="flex flex-1 flex-col">
      <div className="flex items-center justify-between gap-3">
        <p className="font-heading text-xl leading-none text-milk">উইশ বক্স ২০২৭</p>
      </div>
      <Card className="mt-6 flex flex-col gap-3" aria-busy="true">
        <div className="h-4 w-24 animate-pulse rounded-full bg-milk/10" />
        <div className="h-8 w-3/4 animate-pulse rounded-full bg-milk/10" />
        <div className="h-4 w-full animate-pulse rounded-full bg-milk/10" />
        <div className="h-4 w-5/6 animate-pulse rounded-full bg-milk/10" />
        <p role="status" className="pt-2 text-base leading-relaxed text-milk/75">
          লোড হচ্ছে...
        </p>
      </Card>
    </main>
  );
}
