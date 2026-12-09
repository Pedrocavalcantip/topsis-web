'use client'

import { useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { ufpeUnitLabel } from '@/lib/ufpe-study'
import { cn } from '@/lib/utils'
import type { TopsisResult } from '@/lib/api'
import { formatNumber as fmt, type Criterion } from '@/lib/decision'
import { TypeTag, buttonSecondary } from '@/components/decision/ui'

type Step = {
  title: string
  summary: string
  formula: string
}

type Hover = { row: number | null; col: number | null }

const STEPS: Step[] = [
  {
    title: 'Matriz original',
    summary: 'Valores de cada alternativa nas unidades originais.',
    formula: 'X = [xᵢⱼ]  m × n',
  },
  {
    title: 'Matriz normalizada',
    summary: 'Divisão pela norma euclidiana da coluna. Uma coluna toda zero permanece zero.',
    formula: 'rᵢⱼ = xᵢⱼ / √(Σᵢ xᵢⱼ²)',
  },
  {
    title: 'Matriz ponderada',
    summary: 'Os valores normalizados são multiplicados pelo peso do critério.',
    formula: 'vᵢⱼ = wⱼ · rᵢⱼ',
  },
  {
    title: 'Soluções ideais',
    summary: 'O ideal reúne os melhores valores ponderados observados. O anti-ideal reúne os piores.',
    formula: 'vⱼ⁺ = máx. (benefício) ou mín. (custo) · vⱼ⁻ faz o inverso',
  },
  {
    title: 'Distâncias',
    summary: 'Distância euclidiana até as soluções ideal e anti-ideal.',
    formula: 'Dᵢ⁺ = √(Σⱼ(vᵢⱼ − vⱼ⁺)²) · Dᵢ⁻ = √(Σⱼ(vᵢⱼ − vⱼ⁻)²)',
  },
  {
    title: 'Coeficientes finais',
    summary:
      'Quanto maior o coeficiente, melhor a posição. Quando ambas as distâncias são zero, o coeficiente é indefinido.',
    formula: 'Cᵢ* = Dᵢ⁻ / (Dᵢ⁺ + Dᵢ⁻)',
  },
]

export function StepsTab({ result, criteria }: { result: TopsisResult; criteria: Criterion[] }) {
  const [step, setStep] = useState(0)
  const [direction, setDirection] = useState<'forward' | 'back'>('forward')
  const [hover, setHover] = useState<Hover>({ row: null, col: null })
  const current = STEPS[step]
  const matrixProps = { criteria, alternatives: result.decision.alternatives, hover, setHover }
  const matrixViews = [
    <Matrix key="original" {...matrixProps} values={result.decision.matrix} showUnits />,
    <Matrix key="normalized" {...matrixProps} values={result.normalized_matrix} />,
    <Matrix
      key="weighted"
      {...matrixProps}
      values={result.weighted_matrix}
      weights={result.decision.weights}
    />,
    <Matrix
      key="ideals"
      {...matrixProps}
      values={result.weighted_matrix}
      extraRows={[
        { label: 'A⁺ ideal', values: result.positive_ideal, strong: true },
        { label: 'A⁻ anti-ideal', values: result.negative_ideal },
      ]}
    />,
    <DistanceView key="distances" result={result} />,
    <ClosenessView key="scores" result={result} />,
  ]

  const go = (next: number) => {
    if (next < 0 || next >= STEPS.length || next === step) return
    setDirection(next > step ? 'forward' : 'back')
    setStep(next)
    setHover({ row: null, col: null })
  }

  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
      <nav aria-label="Etapas do cálculo" className="min-w-0 lg:col-span-4">
        <ol className="relative flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:gap-0 lg:overflow-visible lg:pb-0">
          <span
            aria-hidden="true"
            className="absolute bottom-3 left-[11px] top-3 hidden w-px bg-border lg:block"
          />
          <span
            aria-hidden="true"
            className="absolute left-[11px] top-3 hidden w-px bg-foreground transition-[height] duration-500 ease-out-soft lg:block"
            style={{
              height: `calc(${(step / (STEPS.length - 1)) * 100}% - ${(step / (STEPS.length - 1)) * 24}px)`,
            }}
          />
          {STEPS.map((s, i) => {
            const state = i === step ? 'current' : i < step ? 'done' : 'todo'
            return (
              <li key={s.title} className="shrink-0">
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-current={state === 'current' ? 'step' : undefined}
                  className={cn(
                    'group relative flex items-center gap-4 rounded-md py-3 pr-3 text-left transition-colors lg:w-full',
                    state === 'current' ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <span
                    className={cn(
                      'relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full border font-mono text-[10px] transition-[background-color,border-color,color,transform] duration-300',
                      state === 'current' && 'scale-110 border-foreground bg-foreground text-background',
                      state === 'done' && 'border-foreground bg-background text-foreground',
                      state === 'todo' && 'border-border bg-background group-hover:border-foreground/40',
                    )}
                  >
                    {i + 1}
                  </span>
                  <span className="whitespace-nowrap text-sm font-medium lg:whitespace-normal">
                    {s.title}
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
      </nav>

      <section className="flex min-w-0 flex-col gap-8 lg:col-span-8">
        <div
          key={step}
          className={cn(
            'flex flex-col gap-8',
            direction === 'forward' ? 'animate-step-forward' : 'animate-step-back',
          )}
        >
          <header className="flex flex-col gap-3">
            <span className="font-mono text-xs text-muted-foreground">
              Etapa {String(step + 1).padStart(2, '0')} de {String(STEPS.length).padStart(2, '0')}
            </span>
            <h2 className="text-3xl font-semibold tracking-tight">{current.title}</h2>
            <p className="max-w-xl text-pretty text-[15px] leading-relaxed text-muted-foreground">
              {current.summary}
            </p>
            <code className="mt-1 max-w-full self-start break-words rounded-md bg-muted px-3 py-2 font-mono text-[13px]">
              {current.formula}
            </code>
          </header>
          {matrixViews[step]}
        </div>

        <div className="flex items-center justify-between border-t border-border pt-6">
          <span className="text-xs text-muted-foreground">Valores arredondados para exibição.</span>
          <div className="flex gap-2">
            <button
              type="button"
              className={buttonSecondary}
              onClick={() => go(step - 1)}
              disabled={step === 0}
            >
              <ArrowLeft className="size-3.5" />
              <span className="sr-only sm:not-sr-only">Anterior</span>
            </button>
            <button
              type="button"
              className={buttonSecondary}
              onClick={() => go(step + 1)}
              disabled={step === STEPS.length - 1}
            >
              <span className="sr-only sm:not-sr-only">Próxima</span>
              <ArrowRight className="size-3.5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}

function Matrix({
  values,
  criteria,
  alternatives,
  hover,
  setHover,
  showUnits,
  weights,
  extraRows,
}: {
  values: number[][]
  criteria: Criterion[]
  alternatives: string[]
  hover: Hover
  setHover: (h: Hover) => void
  showUnits?: boolean
  weights?: number[]
  extraRows?: { label: string; values: number[]; strong?: boolean }[]
}) {
  const cellTone = (i: number, j: number) => {
    if (hover.row === i && hover.col === j) return 'bg-chart-accent text-background'
    if (hover.row === i || hover.col === j) return 'bg-muted'
    return ''
  }

  return (
    <div
      className="overflow-x-auto rounded-xl border border-border"
      tabIndex={0}
      role="region"
      aria-label="Matriz da etapa"
      onMouseLeave={() => setHover({ row: null, col: null })}
    >
      <table className="w-full min-w-[560px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-border bg-subtle">
            <th scope="col" className="px-4 py-3 text-left text-xs font-normal text-muted-foreground">
              Alternativa
            </th>
            {criteria.map((c, j) => (
              <th
                key={c.id}
                scope="col"
                className={cn(
                  'px-4 py-3 text-right align-bottom transition-colors',
                  hover.col === j && 'bg-muted',
                )}
              >
                <div className="flex flex-col items-end gap-1">
                  <span className="text-[13px] font-medium">{c.name}</span>
                  <span className="flex items-center gap-1.5 font-mono text-[10px] font-normal text-muted-foreground">
                    {showUnits && ufpeUnitLabel(c.id, c.unit)}
                    {weights && `w ${fmt(weights[j], 6)}`}
                    {!showUnits && !weights && `C${j + 1}`}
                    <TypeTag type={c.direction === 'maximize' ? 'max' : 'min'} />
                  </span>
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {values.map((row, i) => (
            <tr key={alternatives[i]} className="border-b border-border last:border-b-0">
              <th
                scope="row"
                className={cn(
                  'px-4 py-3.5 text-left font-medium transition-colors',
                  hover.row === i && 'bg-muted',
                )}
              >
                {alternatives[i]}
              </th>
              {row.map((v, j) => {
                const isIdeal = extraRows?.[0]?.values[j] === v
                const isExtreme = isIdeal || extraRows?.[1]?.values[j] === v
                return (
                  <td
                    key={j}
                    onMouseEnter={() => setHover({ row: i, col: j })}
                    className={cn(
                      'cursor-crosshair px-4 py-3.5 text-right font-mono tabular-nums transition-colors duration-150',
                      cellTone(i, j),
                    )}
                  >
                    <span
                      className={cn(
                        isExtreme && 'rounded px-1.5 py-0.5',
                        isIdeal && hover.row !== i && hover.col !== j && 'bg-chart-accent text-background',
                        isExtreme && !isIdeal && 'ring-1 ring-inset ring-foreground/30',
                      )}
                    >
                      {showUnits ? v.toLocaleString('pt-BR', { maximumSignificantDigits: 17 }) : fmt(v, 6)}
                    </span>
                  </td>
                )
              })}
            </tr>
          ))}
          {extraRows?.map((r) => (
            <tr key={r.label} className={cn('border-t border-border', r.strong ? 'bg-subtle' : '')}>
              <th
                scope="row"
                className="whitespace-nowrap px-4 py-3.5 text-left font-mono text-xs font-medium"
              >
                {r.label}
              </th>
              {r.values.map((v, j) => (
                <td key={j} className="px-4 py-3.5 text-right font-mono tabular-nums">
                  {showUnits ? v.toLocaleString('pt-BR', { maximumSignificantDigits: 17 }) : fmt(v, 6)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function DistanceView({ result }: { result: TopsisResult }) {
  const distances = result.distances_positive.map((dPlus, index) => ({
    dPlus,
    dMinus: result.distances_negative[index],
  }))
  const max = distances.reduce((value, row) => Math.max(value, row.dPlus, row.dMinus), 0) || 1
  const alternatives = result.decision.alternatives
  return (
    <div className="flex flex-col">
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] gap-3 sm:gap-6 border-b border-foreground pb-3 text-xs text-muted-foreground">
        <span />
        <span>D⁺ · até o ideal</span>
        <span>D⁻ · até o anti-ideal</span>
      </div>
      {distances.map((d, i) => (
        <div
          key={i}
          className="group grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] items-center gap-3 sm:gap-6 border-b border-border py-5"
        >
          <span className="break-words font-medium">{alternatives[i]}</span>
          {[d.dPlus, d.dMinus].map((v, k) => (
            <div key={k} className="flex flex-col gap-2">
              <span className="font-mono text-sm tabular-nums">{fmt(v, 6)}</span>
              <div className="h-1 overflow-hidden rounded-full bg-muted">
                <div
                  className={cn(
                    'h-full origin-left animate-rise rounded-full transition-colors',
                    k === 0 ? 'bg-chart-3/60 group-hover:bg-chart-3' : 'bg-chart-accent',
                  )}
                  style={{ width: `${(v / max) * 100}%`, animationDelay: `${i * 80 + k * 40}ms` }}
                />
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

function ClosenessView({ result }: { result: TopsisResult }) {
  const positions = new Map(result.decision.alternatives.map((id, index) => [id, index]))
  return (
    <ol className="flex flex-col">
      {result.ranking.map((entry) => {
        const index = positions.get(entry.alternative)!
        const dPlus = result.distances_positive[index]
        const dMinus = result.distances_negative[index]
        return (
          <li
            key={entry.alternative}
            className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-2 sm:grid-cols-[2.5rem_minmax(0,1fr)_auto_auto] sm:gap-4 border-b border-border py-5 transition-[padding] duration-300 ease-out-soft hover:pl-2"
          >
            <span className="font-mono text-xs text-muted-foreground">
              {String(entry.rank).padStart(2, '0')}
            </span>
            <span className="break-words text-lg font-semibold">{entry.alternative}</span>
            <span className="col-start-2 row-start-2 font-mono text-xs text-muted-foreground sm:col-start-auto sm:row-start-auto">
              {fmt(dMinus, 4)} / ({fmt(dPlus, 4)} + {fmt(dMinus, 4)})
            </span>
            <span
              className={cn(
                'font-mono text-base tabular-nums',
                entry.rank === 1 &&
                  entry.score !== null &&
                  'rounded-md bg-foreground px-2 py-1 text-background',
              )}
            >
              {entry.score === null ? 'Não definido' : fmt(entry.score)}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
