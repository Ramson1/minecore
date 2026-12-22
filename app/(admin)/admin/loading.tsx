import { Skeleton } from "@/components/ui";

export default function AdminLoading() {
  return (
    <div aria-busy="true" aria-label="Loading console page">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Skeleton className="h-3.5 w-40" />
          <Skeleton className="mt-2.5 h-8 w-64" />
          <Skeleton className="mt-2.5 h-4 w-96 max-w-full" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-11 w-32 rounded-xl" />
          <Skeleton className="h-11 w-36 rounded-xl" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Skeleton className="h-[118px]" />
        <Skeleton className="h-[118px]" />
        <Skeleton className="h-[118px]" />
        <Skeleton className="h-[118px]" />
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[1.55fr_1fr]">
        <Skeleton className="h-[330px]" />
        <Skeleton className="h-[330px]" />
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Skeleton className="h-[260px]" />
        <Skeleton className="h-[260px]" />
        <Skeleton className="h-[260px]" />
      </div>
    </div>
  );
}
