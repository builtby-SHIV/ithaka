import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10 sm:py-16">
      <span className="sr-only" role="status">
        Loading
      </span>
      <Card className="w-full max-w-[400px]">
        <CardContent className="flex flex-col gap-4">
          <Skeleton className="mx-auto h-7 w-24" />
          <Skeleton className="h-10 w-full rounded-[10px]" />
          <Skeleton className="h-10 w-full rounded-[10px]" />
          <Skeleton className="h-10 w-full rounded-[10px]" />
        </CardContent>
      </Card>
    </main>
  );
}
