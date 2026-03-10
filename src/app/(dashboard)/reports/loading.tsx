export default function ReportsLoading() {
  return (
    <div className="space-y-6">
      {/* Header skeleton */}
      <div className="space-y-2">
        <div className="h-8 w-36 rounded bg-muted animate-pulse" />
        <div className="h-4 w-64 rounded bg-muted animate-pulse" />
      </div>

      {/* Tabs skeleton */}
      <div className="h-10 w-full max-w-2xl rounded-lg bg-muted animate-pulse" />

      {/* Date range + period skeleton */}
      <div className="flex gap-4">
        <div className="h-10 w-48 rounded-lg bg-muted animate-pulse" />
        <div className="h-10 w-48 rounded-lg bg-muted animate-pulse" />
        <div className="h-10 w-56 rounded-lg bg-muted animate-pulse" />
      </div>

      {/* Stats cards skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="h-24 rounded-xl bg-muted animate-pulse"
          />
        ))}
      </div>

      {/* Chart skeleton */}
      <div className="h-[400px] rounded-xl bg-muted animate-pulse" />
    </div>
  );
}
