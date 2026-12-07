import { AppHeader, PageShell } from "@/components/app-header";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function LoadingShell({ children, width }: { children: React.ReactNode; width?: string }) {
  return (
    <>
      <AppHeader>
        <Skeleton className="h-8 w-24 rounded-[10px]" />
      </AppHeader>
      <PageShell width={width}>
        <span className="sr-only" role="status">
          Loading
        </span>
        {children}
      </PageShell>
    </>
  );
}

export function ListSkeleton() {
  return (
    <LoadingShell>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-6 w-36" />
        {[0, 1, 2].map((i) => (
          <Card key={i}>
            <CardContent className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <Skeleton className="h-5 w-8" />
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-5 w-20" />
              </div>
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-8 w-28 rounded-[10px]" />
            </CardContent>
          </Card>
        ))}
      </div>
    </LoadingShell>
  );
}

export function FormSkeleton({ fields = 3 }: { fields?: number }) {
  return (
    <LoadingShell width="max-w-2xl">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-72 max-w-full" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <Card>
        <CardContent className="flex flex-col gap-5">
          {Array.from({ length: fields }, (_, i) => (
            <div key={i} className="flex flex-col gap-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className={i === fields - 1 ? "h-28 w-full rounded-[10px]" : "h-10 w-full rounded-[10px]"} />
            </div>
          ))}
          <Skeleton className="h-10 w-32 rounded-[10px]" />
        </CardContent>
      </Card>
    </LoadingShell>
  );
}
