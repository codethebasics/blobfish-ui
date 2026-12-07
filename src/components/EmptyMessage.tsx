import type { ReactNode } from 'react'

export function EmptyMessage({ children }: { children: ReactNode }) {
  return <p className="text-sm text-slate-400">{children}</p>
}
