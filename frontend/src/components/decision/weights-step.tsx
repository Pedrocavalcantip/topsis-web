'use client'

import { useState } from 'react'
import { ChevronDown, ChevronUp, GripVertical, Minus, Plus } from 'lucide-react'
import { GlassIndicator } from '@/components/glass'
import { cn } from '@/lib/utils'
import { formatNumber, percentageWeight, weightPercentage, type DecisionDraft, type FieldErrors } from '@/lib/decision'
import { FieldError, fieldProps, Retry } from '@/components/ui'
import { StepHeading, TypeTag } from './ui'

type WeightMode = DecisionDraft['weightMode']
const MODES = [
  { value: 'equal', title: 'Pesos iguais', description: 'Todos os critérios têm a mesma importância.' },
  { value: 'manual', title: 'Pesos manuais', description: 'Defina a importância de cada critério.' },
  { value: 'roc', title: 'Ordenação (ROC)', description: 'Ordene os critérios por importância. Os pesos são calculados automaticamente.' },
] as const

const shade = (i: number, n: number) => {
  const lightness = n <= 1 ? 35 : 28 + (i / (n - 1)) * 55
  return `hsl(${218 - (i % 3) * 10} 65% ${lightness}%)`
}

export function WeightsStep({
  draft,
  weights,
  sum,
  errors,
  onModeChange,
  onManualChange,
  onOrderChange,
  rocError,
  onRetryRoc,
  onCapacityChange,
}: {
  draft: DecisionDraft
  weights: (number | null)[]
  sum: number | null
  errors: FieldErrors
  onModeChange: (mode: WeightMode) => void
  onManualChange: (index: number, value: string) => void
  onOrderChange: (order: string[]) => void
  rocError: string
  onRetryRoc: () => void
  onCapacityChange: (capacity: number | null) => void
}) {
  const { criteria, weightMode: mode } = draft
  const order = draft.roc?.order ?? criteria.map(({ id }) => id)
  const rowOrder = mode === 'roc' ? order.map((id) => criteria.findIndex((c) => c.id === id)) : criteria.map((_, i) => i)
  const capacity = draft.capacity ?? 1
  const capacityEnabled = draft.capacity != null
  const [dragId, setDragId] = useState<string | null>(null)
  function move(id: string, target: number) {
    const from = order.indexOf(id)
    if (from === target || from < 0 || target < 0 || target >= order.length) return
    const next = order.filter((item) => item !== id)
    next.splice(target, 0, id)
    onOrderChange(next)
  }
  const [hoverId, setHoverId] = useState<string | null>(null)
  const ok = sum !== null && Math.abs(sum - 1) <= 1e-9
  const percent = (index: number) => Math.max(0, Math.min(100, (weights[index] ?? 0) * 100))
  const sumPercent = (sum ?? 0) * 100
  const diff = 100 - sumPercent

  return (
    <div className="flex flex-col gap-10">
      <StepHeading
        index="Etapa 03"
        title="Defina a importância dos critérios."
        description="Distribua os pesos entre os critérios. A soma deve ser 100%."
      />

      <div
        role="group"
        aria-label="Método de ponderação"
        className="relative isolate grid overflow-hidden rounded-xl border border-border bg-subtle md:grid-cols-3"
      >
        <GlassIndicator active={mode} dark />
        {MODES.map((m) => {
          const selected = mode === m.value
          return (
            <button
              key={m.value}
              type="button"
              aria-pressed={selected}
              onClick={() => onModeChange(m.value)}
              className={cn(
                'group relative z-10 flex items-start gap-3 p-5 text-left disabled:cursor-default disabled:opacity-80 transition-colors duration-300 ease-out-soft',
                selected ? 'text-background' : 'text-foreground',
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'mt-1 flex size-3.5 shrink-0 items-center justify-center rounded-full border transition-colors',
                  selected ? 'border-background' : 'border-foreground/30 group-hover:border-foreground/60',
                )}
              >
                <span
                  className={cn(
                    'size-1.5 rounded-full bg-background transition-transform duration-300 ease-out-soft',
                    selected ? 'scale-100' : 'scale-0',
                  )}
                />
              </span>
              <span className="flex flex-col gap-1">
                <span className="text-[15px] font-medium">{m.title}</span>
                <span
                  className={cn(
                    'text-[13px] leading-relaxed',
                    selected ? 'text-background/70' : 'text-muted-foreground',
                  )}
                >
                  {m.description}
                </span>
              </span>
            </button>
          )
        })}
      </div>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.35fr)]">
        <div className="flex min-w-0 flex-col gap-6">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Distribuição</span>
              <span className="font-mono">0 — 100%</span>
            </div>
            <div
              className="flex h-10 overflow-hidden rounded-lg bg-muted"
              onMouseLeave={() => setHoverId(null)}
              aria-hidden="true"
            >
              {criteria.map((c, i) => (
                <div
                  key={c.id}
                  onMouseEnter={() => setHoverId(c.id)}
                  className={cn(
                    'relative h-full border-r border-background transition-[width,opacity] duration-500 ease-out-soft last:border-r-0',
                    hoverId && hoverId !== c.id && 'opacity-40',
                  )}
                  style={{ width: `${percent(i)}%`, background: shade(i, criteria.length) }}
                >
                  {percent(i) >= 7 && (
                    <span
                      className={cn(
                        'absolute left-2 top-1/2 -translate-y-1/2 font-mono text-[10px]',
                        i / Math.max(1, criteria.length - 1) < 0.34 ? 'text-background' : 'text-foreground',
                      )}
                    >
                      C{i + 1}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          <ul className="flex flex-col border-t border-border" onMouseLeave={() => setHoverId(null)}>
            {rowOrder.map((index, position) => {
              const c = criteria[index]
              const value = percent(index)
              const id = `weight-${index}`
              return (
                <li
                  key={c.id}
                  onMouseEnter={() => setHoverId(c.id)}
                  draggable={mode === 'roc'}
                  onDragStart={(event) => {
                    setDragId(c.id)
                    event.dataTransfer.effectAllowed = 'move'
                    event.dataTransfer.setData('text/plain', c.id)
                  }}
                  onDragOver={(event) => { if (dragId) event.preventDefault() }}
                  onDrop={(event) => {
                    if (!dragId) return
                    event.preventDefault()
                    move(dragId, position)
                    setDragId(null)
                  }}
                  onDragEnd={() => setDragId(null)}
                  className={cn(
                    'grid grid-cols-[48px_minmax(0,1fr)_100px] items-center gap-2 border-b border-border py-3.5 transition-colors duration-200 md:grid-cols-[48px_minmax(0,1fr)_minmax(0,1.4fr)_100px] md:gap-4',
                    hoverId === c.id && 'bg-subtle',
                    mode === 'roc' && 'cursor-grab active:cursor-grabbing',
                    dragId === c.id && 'opacity-40',
                  )}
                >
                  <span className="flex items-center gap-2 pl-3">
                    <span
                      aria-hidden="true"
                      className="size-2.5 shrink-0 rounded-sm"
                      style={{ background: shade(index, criteria.length) }}
                    />
                    <span className="font-mono text-xs text-muted-foreground">{mode === 'roc' ? `${position + 1}º` : `C${index + 1}`}</span>
                  </span>

                  <span className="flex min-w-0 flex-col items-start gap-1 sm:flex-row sm:items-center sm:gap-2">
                    <span className="line-clamp-2 break-words text-[13px] font-medium sm:text-[15px]">
                      {c.name || `Critério ${index + 1}`}
                    </span>
                    <TypeTag type={c.direction === 'maximize' ? 'max' : 'min'} className="shrink-0" />
                  </span>

                  <div className="col-span-3 flex items-center gap-3 md:col-span-1">
                    {mode === 'manual' && (
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={0.5}
                        value={value}
                        onChange={(e) => onManualChange(index, String(Number(e.target.value) / 100))}
                        aria-label={`Peso em percentual de ${c.name || `critério ${index + 1}`}`}
                        className="range w-full"
                        style={{ '--fill': `${value}%` } as React.CSSProperties}
                      />
                    )}
                    {mode === 'roc' && (
                      <div className="flex w-full items-center gap-3">
                        <GripVertical className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                        <div className="h-0.5 flex-1 rounded-full bg-muted" aria-hidden="true">
                          <div className="h-full rounded-full bg-chart-accent transition-[width] duration-500 ease-out-soft" style={{ width: `${value}%` }} />
                        </div>
                        {([-1, 1] as const).map((offset) => {
                          const Icon = offset < 0 ? ChevronUp : ChevronDown
                          return (
                            <button key={offset} type="button" onClick={() => move(c.id, position + offset)}
                              disabled={position + offset < 0 || position + offset >= order.length}
                              aria-label={`${offset < 0 ? 'Aumentar' : 'Diminuir'} importância de ${c.name}`}
                              className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-30">
                              <Icon className="size-4" />
                            </button>
                          )
                        })}
                      </div>
                    )}
                    {mode === 'equal' && (
                      <div className="h-0.5 w-full rounded-full bg-muted" aria-hidden="true">
                        <div
                          className="h-full rounded-full bg-chart-accent/60 transition-[width] duration-500 ease-out-soft"
                          style={{ width: `${value}%` }}
                        />
                      </div>
                    )}
                  </div>

                  <div className="col-start-3 row-start-1 flex items-center justify-end pr-3 md:col-start-auto md:row-start-auto">
                    {mode === 'manual' ? (
                      <label className="flex items-center gap-0.5 rounded-md border border-border bg-subtle px-1.5 transition-colors focus-within:border-border hover:border-border">
                        <span className="sr-only">Peso de {c.name || `critério ${index + 1}`}</span>
                        <PercentageInput id={id} error={errors[id]} weight={c.weight} onChange={(weight) => onManualChange(index, weight)} />
                        <span aria-hidden="true">%</span>
                      </label>
                    ) : (
                      <span className="font-mono text-sm tabular-nums">{weights[index] === null ? '—' : `${formatNumber(value, 1)}%`}</span>
                    )}
                  </div>
                  {errors[id] && (
                    <div className="col-span-full px-3">
                      <FieldError id={id} message={errors[id]} />
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
          {mode === 'roc' && (
            <div className="space-y-2 text-xs text-muted-foreground">
              <p>Arraste ou use as setas para ordenar, começando pelo critério mais importante.</p>
              {!draft.roc?.weights && rocError ? (
                <div className="flex flex-wrap items-center gap-2" role="alert">
                  <span className="text-destructive">{rocError}</span>
                  <Retry onClick={onRetryRoc} />
                </div>
              ) : !draft.roc?.weights && <p role="status">Calculando pesos ROC…</p>}
            </div>
          )}
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
          <div className="flex flex-col gap-4 rounded-xl border border-border p-5" aria-live="polite">
            <span className="text-xs text-muted-foreground">Soma dos pesos</span>
            <span
              className={cn(
                'font-mono text-4xl tabular-nums tracking-tight transition-colors',
                !ok && 'text-muted-foreground',
              )}
            >
              {sum === null ? '—' : formatNumber(sumPercent, 1)}
              <span className="text-xl text-muted-foreground">%</span>
            </span>
            <div className="relative h-1.5 rounded-full bg-muted" aria-hidden="true">
              <div
                className="h-full rounded-full bg-foreground transition-[width] duration-500 ease-out-soft"
                style={{ width: `${Math.min(100, sumPercent)}%` }}
              />
              {sumPercent > 100 && (
                <div
                  className="absolute right-0 top-0 h-full rounded-r-full bg-destructive/70"
                  style={{ width: `${Math.min(100, sumPercent - 100)}%` }}
                />
              )}
            </div>
            <div className="flex items-center justify-between gap-3 text-[13px]">
              <span className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className={cn('size-1.5 rounded-full', ok ? 'bg-foreground' : 'bg-destructive')}
                />
                {ok
                  ? 'Soma correta'
                  : sum === null
                  ? (mode === 'roc' ? 'Pesos indisponíveis' : 'Revise os pesos')
                  : diff > 0
                  ? 'Soma abaixo de 100%'
                  : 'Soma acima de 100%'}
              </span>
            </div>
            <div id="weight-sum" tabIndex={-1}><FieldError id="weight-sum" message={errors['weight-sum']} /></div>
          </div>

          <div className="flex flex-col gap-4 rounded-xl border border-border p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-1">
                <span id="capacity-label" className="text-[15px] font-medium">
                  Limite de priorização
                </span>
                <span className="text-[13px] leading-relaxed text-muted-foreground">Defina quantas alternativas devem ser priorizadas.</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={capacityEnabled}
                aria-labelledby="capacity-label"
                onClick={() => onCapacityChange(capacityEnabled ? null : 1)}
                className={cn(
                  'relative h-5 w-9 shrink-0 rounded-full transition-colors duration-300',
                  capacityEnabled ? 'bg-foreground' : 'bg-input',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute left-0.5 top-0.5 size-4 rounded-full bg-background shadow-sm transition-transform duration-300 ease-out-soft',
                    capacityEnabled && 'translate-x-4',
                  )}
                />
              </button>
            </div>

            <p className="text-xs leading-relaxed text-muted-foreground">Este limite representa um corte no ranking. Não otimiza recursos. Empates no limite são destacados como grupo.</p>
            <div
              className={cn(
                'grid transition-[grid-template-rows,opacity] duration-500 ease-out-soft',
                capacityEnabled ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
              )}
            >
              <div className="overflow-hidden" inert={!capacityEnabled}>
                <div className="flex items-center justify-between border-t border-border pt-4">
                  <span className="text-[13px] text-muted-foreground">Alternativas priorizadas</span>
                  <div className="flex items-center rounded-lg border border-border">
                    <button
                      type="button"
                      onClick={() => onCapacityChange(Math.max(1, capacity - 1))}
                      disabled={!capacityEnabled || capacity <= 1}
                      aria-label="Diminuir limite de priorização"
                      className="flex size-8 items-center justify-center text-muted-foreground transition-colors hover:text-foreground disabled:opacity-30"
                    >
                      <Minus className="size-3.5" />
                    </button>
                    <span className="w-8 text-center font-mono text-sm tabular-nums" aria-live="polite">
                      {capacity}
                    </span>
                    <button
                      type="button"
                      onClick={() => onCapacityChange(Math.min(draft.alternatives.length, capacity + 1))}
                      disabled={!capacityEnabled || capacity >= draft.alternatives.length}
                      aria-label="Aumentar limite de priorização"
                      className="flex size-8 items-center justify-center text-muted-foreground transition-colors hover:text-foreground disabled:opacity-30"
                    >
                      <Plus className="size-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

function PercentageInput({ id, error, weight, onChange }: { id: string; error?: string; weight: string; onChange: (weight: string) => void }) {
  const [editing, setEditing] = useState<string | null>(null)
  return <input {...fieldProps(id, error)} type="text" inputMode="decimal"
    value={editing ?? weightPercentage(weight)}
    onFocus={() => setEditing(weightPercentage(weight))}
    onBlur={() => setEditing(null)}
    onChange={(event) => { setEditing(event.target.value); onChange(percentageWeight(event.target.value)) }}
    className="h-8 w-20 min-w-0 bg-transparent text-right font-mono text-sm tabular-nums" />
}
