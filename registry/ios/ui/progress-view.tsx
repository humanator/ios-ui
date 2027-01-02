export function ProgressView({ label, value }: { label: string; value?: number }) {
  const fraction = value === undefined ? undefined : Math.min(1, Math.max(0, value))
  return <div data-slot="progress-view" role="progressbar" aria-label={label}
    aria-valuenow={fraction === undefined ? undefined : Math.round(fraction * 100)}>
    {fraction === undefined ?
      <svg viewBox="0 0 20 20" aria-hidden className="size-5 text-muted-foreground motion-safe:animate-[spin_0.8s_steps(8)_infinite] desktop:size-4">
        {Array.from({ length: 8 }, (_, i) => <path key={i} d="M10 1.5v4" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
          opacity={(i + 1) / 8} transform={'rotate(' + i * 45 + ' 10 10)'} />)}
      </svg> :
      <div className="h-1 overflow-hidden rounded-full bg-foreground/15 contrast-more:bg-foreground/40">
        <div className="h-full rounded-full bg-primary motion-safe:transition-[width]" style={{ width: fraction * 100 + '%' }} />
      </div>}
  </div>
}
