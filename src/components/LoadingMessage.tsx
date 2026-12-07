import type { ReactNode } from 'react'

export function LoadingMessage({ children }: { children: ReactNode }) {
  return <p className="text-sm text-slate-400">{children}</p>
}
