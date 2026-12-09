import { Reveal } from '@/components/reveal'

export function SectionHeading({
  index,
  label,
  title,
  description,
  id,
  children,
}: {
  index: string
  label: string
  title: string
  description?: string
  id: string
  children?: React.ReactNode
}) {
  return (
    <Reveal>
      <div className="flex flex-col gap-8 border-t border-border pt-10 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex max-w-2xl flex-col gap-5">
          <p className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
            <span className="font-mono tracking-normal text-foreground">{index}</span>
            <span aria-hidden="true" className="h-px w-6 bg-border" />
            {label}
          </p>
          <h2
            id={id}
            className="text-balance text-3xl font-semibold leading-[1.08] tracking-[-0.03em] md:text-[44px]"
          >
            {title}
          </h2>
          {description && (
            <p className="max-w-xl text-pretty text-[15px] leading-relaxed text-muted-foreground">
              {description}
            </p>
          )}
        </div>
        {children && <div className="flex shrink-0 flex-wrap items-center gap-3">{children}</div>}
      </div>
    </Reveal>
  )
}
