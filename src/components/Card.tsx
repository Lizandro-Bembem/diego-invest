import type { ComponentProps } from 'react'

export function Card({ className = '', ...props }: ComponentProps<'section'>) {
  return <section className={`rounded-[28px] bg-card p-5 shadow-card ${className}`} {...props} />
}
