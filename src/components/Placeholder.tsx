export function Placeholder({ title }: { title: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-100">
      <h1 className="text-3xl font-semibold">{title}</h1>
    </main>
  )
}
