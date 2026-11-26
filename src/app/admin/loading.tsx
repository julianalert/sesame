export default function Loading() {
  return (
    <div className="space-y-5" aria-busy="true">
      <div className="h-9 w-64 animate-pulse rounded-lg bg-muted" />
      <div className="h-44 animate-pulse rounded-lg bg-muted" />
      <div className="h-64 animate-pulse rounded-lg bg-muted" />
    </div>
  );
}
