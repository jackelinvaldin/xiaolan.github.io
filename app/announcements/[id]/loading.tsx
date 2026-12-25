export default function Loading() {
  return (
    <main className="px-4 pb-24 pt-32" aria-busy="true">
      <div className="mx-auto max-w-4xl">
        <div className="skeleton h-5 w-28" />
        <div className="panel mt-8 p-7 md:p-10">
          <div className="skeleton h-6 w-48" />
          <div className="skeleton mt-6 h-12 w-4/5" />
          <div className="skeleton mt-6 h-5 w-full" />
          <div className="skeleton mt-10 h-48 w-full" />
        </div>
      </div>
    </main>
  );
}
