'use client'

import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

export type StepInfo = {
  title: string
  summary: string
  complete: boolean
}

export function Stepper({
  steps,
  current,
  onSelect,
  disabled,
}: {
  steps: StepInfo[]
  current: number
  disabled: boolean
  onSelect: (index: number) => void
}) {
  const completed = steps.filter((s) => s.complete).length

  return (
    <nav aria-label="Etapas da decisão" className="relative">
      <ol className="grid grid-cols-3">
        {steps.map((step, i) => {
          const active = i === current
          return (
            <li key={step.title}>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onSelect(i)}
                aria-current={active ? 'step' : undefined}
                className="group flex w-full flex-col items-start gap-2 py-5 pr-1 sm:pr-4 text-left outline-none focus-visible:bg-subtle"
              >
                <span className="flex items-center gap-2">
                  <span
                    className={cn(
                      'font-mono text-xs transition-colors duration-300',
                      active ? 'text-foreground' : 'text-muted-foreground',
                    )}
                  >
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      'flex size-4 items-center justify-center rounded-full border transition-all duration-300 ease-out-soft',
                      step.complete
                        ? 'scale-100 border-emerald-700 bg-emerald-50 text-emerald-700'
                        : active ? 'scale-100 border-foreground bg-foreground text-transparent' : 'scale-90 border-border bg-muted text-transparent',
                    )}
                  >
                    <Check className="size-2.5" strokeWidth={3} />
                  </span>
                  <span className="sr-only">{step.complete ? 'Etapa concluída' : active ? 'Etapa atual' : 'Etapa pendente'}</span>
                </span>
                <span
                  className={cn(
                    'text-[15px] font-medium tracking-tight transition-colors duration-300 md:text-base',
                    active ? 'text-foreground' : 'text-muted-foreground group-hover:text-foreground',
                  )}
                >
                  {step.title}
                </span>
                <span className="hidden max-w-full truncate text-xs text-muted-foreground sm:block">
                  {step.summary}
                </span>
              </button>
            </li>
          )
        })}
      </ol>

      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-px bg-border" />
      <div
        aria-hidden="true"
        className="absolute bottom-0 h-px bg-emerald-700/30 transition-[width] duration-700 ease-out-soft"
        style={{ left: 0, width: `${(completed / steps.length) * 100}%` }}
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-px h-0.5 bg-foreground transition-[left] duration-500 ease-out-soft"
        style={{ left: `${(current / steps.length) * 100}%`, width: `${100 / steps.length}%` }}
      />
    </nav>
  )
}
