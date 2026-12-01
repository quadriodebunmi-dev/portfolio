export default function PageHeader({ title, children }) {
  return (
    <header className="border-b border-line bg-surface">
      <div className="page py-4 md:py-5">
        <h1 style={{ fontSize: 'clamp(2.25rem, 5vw, 3.75rem)' }}>{title}</h1>
        {children && <p className="prose-measure mt-4 text-lg text-muted">{children}</p>}
      </div>
    </header>
  );
}
