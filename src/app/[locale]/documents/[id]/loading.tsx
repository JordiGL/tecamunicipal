export default function DocumentDetailLoading() {
  return (
    <div
      className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
      aria-busy="true"
    >
      <div className="h-80 animate-pulse rounded-2xl border border-border bg-card shadow-sm" />
      <div className="h-44 animate-pulse rounded-2xl border border-border bg-card shadow-sm" />
    </div>
  );
}
