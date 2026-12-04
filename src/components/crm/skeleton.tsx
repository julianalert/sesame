/** Shown in place of a page while it reads its data. */
export function PageSkeleton() {
  return (
    <div className="content" aria-busy="true" aria-label="Chargement">
      <div className="wrap skel">
        <i style={{ width: 220, height: 34 }} />
        <i style={{ height: 120 }} />
        <i style={{ height: 240 }} />
      </div>
    </div>
  );
}
