import type { ReactNode } from 'react'

/** The V2 shell sets the page background, so Learn needs no extra layout. */
export default function TrainingLayout({ children }: { children: ReactNode }) {
  return <>{children}</>
}
