export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: React.ReactNode;
}) {
  return (
    <section className="wrap max-w-3xl pt-14 pb-24">
      <p className="eyebrow">Small print</p>
      <h1 className="mt-4 text-4xl">{title}</h1>
      <p className="mt-3 text-xs text-muted">Last updated {updated}</p>
      <div className="legal mt-10 space-y-7 text-[15px] leading-relaxed text-body">{children}</div>
    </section>
  );
}
