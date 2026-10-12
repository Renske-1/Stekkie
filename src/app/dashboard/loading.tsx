export default function DashboardLoading() {
  return (
    <div className="flex flex-col gap-6" role="status" aria-label="Bezig met laden">
      <div className="h-10 w-56 animate-pulse rounded-lg bg-black/10" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="h-24 animate-pulse rounded-xl bg-black/10" />
        <div className="h-24 animate-pulse rounded-xl bg-black/10" />
        <div className="h-24 animate-pulse rounded-xl bg-black/10" />
      </div>
      <div className="h-48 animate-pulse rounded-xl bg-black/10" />
    </div>
  );
}
