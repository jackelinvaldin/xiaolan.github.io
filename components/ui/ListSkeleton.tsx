/** 动态页面取数时的骨架。点击导航后立刻出现，不会像卡住一样没反应。 */
export function ListSkeleton({ title }: { title: string }) {
  return (
    <main className="px-4 pb-24 pt-32" aria-busy="true">
      <section className="mx-auto max-w-7xl">
        <div className="skeleton h-4 w-32" />
        <p className="mt-3 text-4xl font-bold leading-[1.15] tracking-tight md:text-6xl">{title}</p>
        <div className="skeleton mt-6 h-6 w-full max-w-xl" />
        <div className="mt-14 grid gap-4 md:grid-cols-2">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="panel p-6">
              <div className="skeleton h-4 w-28" />
              <div className="skeleton mt-5 h-7 w-3/4" />
              <div className="skeleton mt-4 h-4 w-full" />
              <div className="skeleton mt-3 h-4 w-2/3" />
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
