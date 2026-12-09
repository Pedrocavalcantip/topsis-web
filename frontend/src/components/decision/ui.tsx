import { cn } from '@/lib/utils'

export const buttonPrimary =
  'glass-press inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-foreground px-4 text-[13px] font-medium text-background transition-[background-color,scale,opacity] duration-200 ease-out-soft hover:bg-foreground/85 disabled:pointer-events-none disabled:opacity-60'

export const buttonSecondary =
  'glass-press inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 text-[13px] font-medium text-foreground transition-[background-color,border-color,scale] duration-200 ease-out-soft hover:border-foreground/25 hover:bg-subtle disabled:pointer-events-none disabled:opacity-50'

export const buttonGhost =
  'glass-press inline-flex h-9 items-center justify-center gap-2 rounded-md px-3 text-[13px] text-muted-foreground transition-[background-color,color,scale] duration-200 hover:bg-muted hover:text-foreground'

export const eyebrow = 'text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground'

export function StepHeading({
  index,
  title,
  description,
  children,
}: {
  index: string
  title: string
  description: string
  children?: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-6 border-b border-border pb-8 lg:flex-row lg:items-end lg:justify-between">
      <div className="flex max-w-xl flex-col gap-3">
        <span className="font-mono text-xs text-muted-foreground">{index}</span>
        <h2 className="text-balance text-2xl font-semibold tracking-tight md:text-3xl">{title}</h2>
        <p className="text-pretty text-[15px] leading-relaxed text-muted-foreground">{description}</p>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  )
}

export function TypeTag({ type, className }: { type: 'max' | 'min'; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wide',
        type === 'max' ? 'bg-foreground text-background' : 'border border-border text-muted-foreground',
        className,
      )}
    >
      <span aria-hidden="true">{type === 'max' ? '↑' : '↓'}</span>
      {type}
    </span>
  )
}
