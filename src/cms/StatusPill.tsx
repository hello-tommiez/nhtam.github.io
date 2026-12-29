import type { ReactNode } from 'react'

export function StatusPill({ tone, children }: { tone: 'success' | 'warning' | 'info'; children: ReactNode }) {
  return <span className={`status status--${tone}`}>{children}</span>
}
