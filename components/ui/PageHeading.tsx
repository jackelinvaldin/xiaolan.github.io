/** 子页面统一的页头。 */
export function PageHeading({ label, title, children }: { label: React.ReactNode; title: string; children?: React.ReactNode }) {
  return (
    <>
      <p className="text-sm font-medium tracking-[0.16em] text-ink-faint">{label}</p>
      <h1 className="mt-3 text-4xl font-bold leading-[1.15] tracking-tight md:text-6xl">{title}</h1>
      {children ? <p className="mt-5 max-w-2xl text-lg leading-8 text-ink-soft">{children}</p> : null}
    </>
  );
}
