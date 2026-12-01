export function LoadingState({ label = 'Loading' }) {
  return (
    <div className="py-16 text-center text-muted" role="status" aria-live="polite">
      {label}…
    </div>
  );
}
export function ErrorState({ error, onRetry }) {
  return (
    <div className="alert alert-error my-8" role="alert">
      <p>{error?.message || 'Something went wrong.'}</p>
      {onRetry && (
        <button type="button" className="btn btn-ghost btn-sm mt-3" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
export function EmptyState({ title, children }) {
  return (
    <div className="rounded-md border border-dashed border-line px-6 py-14 text-center">
      <p className="font-display text-xl">{title}</p>
      {children && <p className="mx-auto mt-2 max-w-md text-muted">{children}</p>}
    </div>
  );
}
