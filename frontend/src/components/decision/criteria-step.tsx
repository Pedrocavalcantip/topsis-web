'use client'

import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { ufpeUnitLabel } from '@/lib/ufpe-study'
import { cn } from '@/lib/utils'
import type { Criterion, FieldErrors } from '@/lib/decision'
import type { Preference } from '@/lib/api'
import { FieldError, fieldProps } from '@/components/ui'
import { StepHeading } from './ui'
import { CriterionHelp } from './criterion-help'

function ObjectiveToggle({
  value,
  onChange,
  label,
}: {
  value: Preference
  onChange: (value: Preference) => void
  label: string
}) {
  const options: { value: Preference; label: string; symbol: string }[] = [
    { value: 'maximize', label: 'Maximizar', symbol: '↑' },
    { value: 'minimize', label: 'Minimizar', symbol: '↓' },
  ]
  return (
    <div
      role="group"
      aria-label={label}
      className="relative grid h-9 w-full grid-cols-2 rounded-lg bg-muted p-0.5"
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] glass-morph rounded-md transition-transform duration-350 ease-out-soft"
        style={{ transform: value === 'minimize' ? 'translateX(100%)' : 'translateX(0)' }}
      />
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            'relative z-10 flex items-center justify-center gap-1.5 rounded-md text-[13px] transition-colors duration-200',
            value === option.value ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          <span aria-hidden="true" className="font-mono text-xs">
            {option.symbol}
          </span>
          {option.label}
        </button>
      ))}
    </div>
  )
}

export function CriteriaStep({
  criteria,
  errors,
  onChange,
}: {
  errors: FieldErrors
  criteria: Criterion[]
  onChange: (criteria: Criterion[]) => void
}) {
  const [focusId, setFocusId] = useState<string | null>(null)

  const add = () => {
    const criterion: Criterion = {
      id: crypto.randomUUID(),
      name: '',
      unit: '',
      direction: 'maximize',
      weight: '0',
    }
    onChange([...criteria, criterion])
    setFocusId(criterion.id)
  }

  const patch = (id: string, value: Partial<Criterion>) =>
    onChange(criteria.map((c) => (c.id === id ? { ...c, ...value } : c)))

  const benefit = criteria.filter((c) => c.direction === 'maximize').length
  const cost = criteria.length - benefit
  const unnamed = criteria.filter((c) => !c.name.trim()).length

  return (
    <div className="flex flex-col gap-10">
      <StepHeading
        index="Etapa 01"
        title="Defina os critérios."
        description="Escolha os critérios de avaliação e indique se valores maiores ou menores são preferíveis."
      />

      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(260px,0.3fr)]">
        <div className="flex min-w-0 flex-col">
          <div className="hidden grid-cols-[36px_minmax(0,1fr)_minmax(80px,0.65fr)_minmax(174px,0.9fr)_36px] items-center gap-4 border-b border-border pb-3 text-xs text-muted-foreground md:grid">
            <span>#</span>
            <span>Critério</span>
            <span>Unidade</span>
            <span>Direção de preferência</span>
            <span className="sr-only">Ações</span>
          </div>

          <ul className="flex min-w-0 flex-col">
            {criteria.map((criterion, i) => {
              const id = `criterion-name-${i}`
              return (
                <li
                  key={criterion.id}
                  className={cn(
                    'group relative flex flex-col gap-3 border-b border-border py-4 transition-[opacity,transform,background-color] duration-200 ease-out-soft focus-within:bg-subtle hover:bg-subtle md:grid md:grid-cols-[36px_minmax(0,1fr)_minmax(80px,0.65fr)_minmax(174px,0.9fr)_36px] md:items-center md:gap-4 md:py-2.5',
                    focusId === criterion.id && 'animate-page-in',
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 w-px origin-top scale-y-0 bg-foreground transition-transform duration-300 ease-out-soft group-focus-within:scale-y-100"
                  />
                  <span className="pl-3 font-mono text-xs text-muted-foreground">C{i + 1}</span>
                  <div className="min-w-0">
                    <input
                      {...fieldProps(id, errors[id])}
                      value={criterion.name}
                      autoFocus={focusId === criterion.id}
                      onChange={(e) => patch(criterion.id, { name: e.target.value })}
                      onKeyDown={(e) => {
                        if (
                          e.key === 'Enter' &&
                          !e.nativeEvent.isComposing &&
                          e.keyCode !== 229 &&
                          i === criteria.length - 1
                        ) {
                          e.preventDefault()
                          add()
                        }
                      }}
                      placeholder="Nome do critério"
                      aria-label={`Nome do critério ${i + 1}`}
                      className="h-9 w-full rounded-md border border-border bg-subtle px-2 text-[15px] font-medium outline-none transition-colors placeholder:font-normal placeholder:text-muted-foreground/70 hover:bg-background focus:bg-background focus:ring-1 focus:ring-foreground"
                    />
                    <FieldError id={id} message={errors[id]} />
                    {criterion.id.length === 1 && <CriterionHelp criterion={criterion} label="Consultar escala" />}
                  </div>
                  <input
                    value={ufpeUnitLabel(criterion.id, criterion.unit)}
                    onChange={(e) => patch(criterion.id, { unit: e.target.value })}
                    placeholder="ex.: R$, dias, 1–5"
                    aria-label={`Unidade do critério ${i + 1}`}
                    className="h-9 w-full rounded-md border border-border bg-subtle px-2 font-mono text-[13px] outline-none transition-colors placeholder:font-sans placeholder:text-muted-foreground/70 hover:bg-background focus:bg-background focus:ring-1 focus:ring-foreground"
                  />
                  <ObjectiveToggle
                    value={criterion.direction}
                    onChange={(direction) => patch(criterion.id, { direction })}
                    label={`Direção de preferência do critério ${criterion.name || i + 1}`}
                  />
                  <button
                    type="button"
                    onClick={() => onChange(criteria.filter((item) => item.id !== criterion.id))}
                    disabled={criteria.length <= 1}
                    aria-label={`Remover critério ${criterion.name || i + 1}`}
                    className="flex size-9 items-center justify-center self-end rounded-md text-muted-foreground opacity-100 transition-[background-color,color] duration-200 hover:bg-muted hover:text-foreground focus-visible:opacity-100 disabled:hidden md:self-auto"
                  >
                    <X className="size-4" />
                  </button>
                </li>
              )
            })}
          </ul>

          <button
            type="button"
            onClick={add}
            className="group mt-4 flex h-12 items-center justify-between rounded-lg border border-dashed border-border px-4 text-[13px] text-muted-foreground transition-[border-color,color,background-color] duration-300 ease-out-soft hover:border-foreground/40 hover:bg-subtle hover:text-foreground"
          >
            <span className="flex items-center gap-2">
              <Plus className="size-4 transition-transform duration-300 ease-out-soft group-hover:rotate-90" />
              Adicionar critério
            </span>
            <span className="hidden font-mono text-[11px] text-muted-foreground sm:inline">
              Enter no último critério
            </span>
          </button>
        </div>

        <aside className="flex flex-col gap-6 lg:sticky lg:top-24 lg:self-start">
          <div className="flex flex-col gap-4 rounded-xl border border-border p-5">
            <span className="text-xs text-muted-foreground">Resumo dos critérios</span>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-3xl tabular-nums tracking-tight">{criteria.length}</span>
              <span className="text-sm text-muted-foreground">critérios</span>
            </div>
            <div className="flex h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
              <div
                className="h-full bg-foreground transition-[width] duration-500 ease-out-soft"
                style={{ width: `${criteria.length ? (benefit / criteria.length) * 100 : 0}%` }}
              />
            </div>
            <dl className="grid grid-cols-2 gap-3 text-[13px]">
              <div className="flex flex-col gap-0.5">
                <dt className="flex items-center gap-1.5 text-muted-foreground">
                  <span aria-hidden="true" className="size-2 rounded-full bg-foreground" />
                  Maximizar
                </dt>
                <dd className="font-mono tabular-nums">{benefit}</dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="flex items-center gap-1.5 text-muted-foreground">
                  <span aria-hidden="true" className="size-2 rounded-full bg-muted ring-1 ring-border" />
                  Minimizar
                </dt>
                <dd className="font-mono tabular-nums">{cost}</dd>
              </div>
            </dl>
            {unnamed > 0 && (
              <p className="border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">
                {unnamed === 1 ? '1 critério sem nome.' : `${unnamed} critérios sem nome.`}
              </p>
            )}
          </div>
          <p className="text-[13px] leading-relaxed text-muted-foreground">
            <span className="text-foreground">Maximizar:</span> quanto maior, melhor. <span className="text-foreground">Minimizar:</span> quanto menor, melhor.
          </p>
        </aside>
      </div>
    </div>
  )
}
