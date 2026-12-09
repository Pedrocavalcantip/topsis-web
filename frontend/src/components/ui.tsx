import Link from 'next/link'
import { Loader2 } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { buttonPrimary, buttonSecondary } from './decision/ui'

export function ButtonLink({ className, ...props }: ComponentProps<typeof Link>) {
  return <Link {...props} className={cn(buttonPrimary, className)} />
}

export function Notice({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return (
    <div
      className={cn(
        'rounded-lg border border-border bg-subtle px-4 py-3 text-sm',
        error && 'text-destructive',
      )}
      role={error ? 'alert' : 'status'}
    >
      {children}
    </div>
  )
}

export function Loading({ children = 'Carregando…' }: { children?: ReactNode }) {
  return (
    <p className="flex items-center gap-3 py-4 text-sm text-muted-foreground" role="status">
      <Loader2 aria-hidden="true" className="size-4 animate-spin" />
      {children}
    </p>
  )
}

export function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={`${id}-error`} className="break-words text-xs text-destructive">
      {message}
    </p>
  ) : null
}

export function fieldProps(id: string, message?: string) {
  return {
    id,
    'aria-invalid': message ? true : undefined,
    'aria-describedby': message ? `${id}-error` : undefined,
  }
}

export function Retry({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={buttonSecondary}>
      Tentar novamente
    </button>
  )
}
