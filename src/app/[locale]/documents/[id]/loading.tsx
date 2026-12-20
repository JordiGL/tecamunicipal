export default function DocumentDetailLoading() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="h-5 w-40 animate-pulse rounded-md bg-muted" />
      <div className="space-y-2">
        <div className="h-5 w-48 animate-pulse rounded-md bg-muted" />
        <div className="h-7 w-2/3 animate-pulse rounded-md bg-muted" />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="h-64 animate-pulse rounded-2xl border border-border bg-card" />
        <div className="h-44 animate-pulse rounded-2xl border border-border bg-card" />
      </div>
    </div>
  );
}
