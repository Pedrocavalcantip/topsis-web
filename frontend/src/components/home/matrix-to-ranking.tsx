'use client'

import { useEffect, useRef, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { calculateDecision, type Preference, type TopsisResult } from '@/lib/api'
import { formatNumber } from '@/lib/decision'
import { ufpeUnitLabel } from '@/lib/ufpe-study'
import { Loading, Notice, Retry } from '@/components/ui'
import { Reveal } from '@/components/reveal'

const STEPS = [
  {
    title: 'Defina os critérios',
    text: 'Escolha o que avaliar e se cada critério deve ser maximizado ou minimizado.',
  },
  {
    title: 'Avalie as alternativas',
    text: 'Informe o desempenho de cada alternativa nos critérios definidos.',
  },
  {
    title: 'Atribua os pesos',
    text: 'Defina a importância relativa de cada critério.',
  },
  {
    title: 'Obtenha o ranking',
    text: 'As alternativas são ordenadas pela proximidade relativa à solução ideal.',
  },
]

type Demo = {
  criteria: { id: string; name: string; unit: string; direction: Preference }[]
  alternatives: string[]
  matrix: number[][]
  weights: number[]
}

const ROW_HEIGHT = 44

export function MatrixToRanking({ demo }: { demo: Demo }) {
  const [step, setStep] = useState(0)
  const [weights, setWeights] = useState(() => demo.weights.map((weight) => weight * 100))
  const [calculation, setCalculation] = useState<{
    key: string
    result?: TopsisResult
    error?: string
  } | null>(null)
  const [attempt, setAttempt] = useState(0)
  const stepRefs = useRef<(HTMLDivElement | null)[]>([])

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setStep(Number((entry.target as HTMLElement).dataset.step))
        })
      },
      { rootMargin: '-45% 0px -45% 0px' },
    )
    stepRefs.current.forEach((el) => el && observer.observe(el))
    return () => observer.disconnect()
  }, [])

  const totalWeight = weights.reduce((a, b) => a + b, 0)
  const visible = step === 3
  const key = `${weights.join(',')}:${attempt}`
  const current = calculation?.key === key ? calculation : null

  useEffect(() => {
    if (!visible) return
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      calculateDecision(
        {
          alternatives: demo.alternatives,
          criteria: demo.criteria.map((criterion) => criterion.id),
          matrix: demo.matrix,
          directions: demo.criteria.map((criterion) => criterion.direction),
          weights: weights.every((weight) => weight === weights[0])
            ? demo.weights : weights.map((weight) => weight / totalWeight),
        },
        controller.signal,
      )
        .then((result) => {
          if (!controller.signal.aborted) setCalculation({ key, result })
        })
        .catch(() => {
          if (!controller.signal.aborted)
            setCalculation({ key, error: 'O cálculo do exemplo está indisponível.' })
        })
    }, 180)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [demo, key, totalWeight, visible, weights])

  const adjustWeight = (index: number, delta: number) => {
    setWeights((w) => w.map((v, i) => (i === index ? Math.min(60, Math.max(5, v + delta)) : v)))
  }

  const goToStep = (i: number) => {
    const el = stepRefs.current[i]
    if (el && window.matchMedia('(min-width: 1024px)').matches) {
      el.scrollIntoView({ behavior: 'auto', block: 'center' })
    }
    setStep(i)
  }

  return (
    <section id="fluxo" aria-labelledby="fluxo-title" className="site-container scroll-mt-16">
      <div className="border-t border-border pt-20 md:pt-28">
        <Reveal className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="flex max-w-xl flex-col gap-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
              Como funciona
            </p>
            <h2
              id="fluxo-title"
              className="text-3xl font-semibold tracking-[-0.03em] text-balance md:text-5xl"
            >
              Da matriz ao ranking
            </h2>
          </div>
          <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
            Exemplo didático P1/P6/P8 · 3 projetos e 3 critérios da UFPE. Pesos iniciais iguais: 1/3 por critério.
          </p>
        </Reveal>

        <div className="mt-12 grid gap-10 lg:mt-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16">
          {/* Etapas: rolagem no desktop */}
          <ol className="relative hidden lg:block">
            <span aria-hidden="true" className="absolute top-0 bottom-0 left-0 w-px bg-border" />
            <span
              aria-hidden="true"
              className="absolute top-0 left-0 w-px bg-foreground transition-[height] duration-700 ease-out-soft"
              style={{ height: `${((step + 1) / STEPS.length) * 100}%` }}
            />
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <div
                  ref={(el) => {
                    stepRefs.current[i] = el
                  }}
                  data-step={i}
                  className="flex min-h-svh items-center pl-8"
                >
                  <button
                    type="button"
                    onClick={() => goToStep(i)}
                    aria-current={step === i ? 'step' : undefined}
                    className={cn(
                      'flex flex-col gap-3 text-left transition-[opacity,transform] duration-500 ease-out-soft',
                      step === i ? 'opacity-100' : 'translate-x-1 opacity-35 hover:opacity-60',
                    )}
                  >
                    <span className="font-mono text-xs text-muted-foreground">
                      {`Etapa ${i + 1} de ${STEPS.length}`}
                    </span>
                    <span className="text-2xl font-semibold tracking-[-0.02em]">{s.title}</span>
                    <span className="max-w-sm text-sm leading-relaxed text-muted-foreground">{s.text}</span>
                  </button>
                </div>
              </li>
            ))}
          </ol>

          <div className="min-w-0 lg:sticky lg:top-0 lg:flex lg:h-svh lg:items-center">
            <div className="flex w-full min-w-0 flex-col gap-5">
              {/* Etapas: abas no mobile */}
              <div className="flex flex-col gap-4 lg:hidden">
                <div
                  role="group"
                  aria-label="Etapas"
                  className="grid min-w-0 grid-cols-4 gap-1 rounded-lg bg-muted p-1"
                >
                  {STEPS.map((s, i) => (
                    <button
                      key={s.title}
                      type="button"
                      aria-pressed={step === i}
                      aria-label={s.title}
                      onClick={() => goToStep(i)}
                      className={cn(
                        'h-8 rounded-md font-mono text-xs transition-all duration-300',
                        step === i ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground',
                      )}
                    >
                      {`0${i + 1}`}
                    </button>
                  ))}
                </div>
                <div className="flex flex-col gap-2">
                  <h3 className="text-xl font-semibold tracking-tight">{STEPS[step].title}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">{STEPS[step].text}</p>
                </div>
              </div>

              {step >= 2 && <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
                <span>{weights.every((weight) => weight === weights[0]) ? 'Pesos iguais · 1/3 por critério' : 'Pesos alterados · simulação do exemplo'}</span>
                <button type="button" onClick={() => setWeights(demo.weights.map((weight) => weight * 100))} className="link-underline">Restaurar pesos iguais</button>
              </div>}
              <DecisionBoard
                demo={demo}
                step={step}
                weights={weights}
                totalWeight={totalWeight}
                onAdjustWeight={adjustWeight}
                result={current?.result}
                error={current?.error}
                onRetry={() => setAttempt((value) => value + 1)}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function DecisionBoard({
  demo,
  step,
  weights,
  totalWeight,
  onAdjustWeight,
  result,
  error,
  onRetry,
}: {
  demo: Demo
  step: number
  weights: number[]
  totalWeight: number
  onAdjustWeight: (index: number, delta: number) => void
  result?: TopsisResult
  error?: string
  onRetry: () => void
}) {
  const highlight = (target: number) => (step === target ? 'bg-subtle' : '')

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border gap-3 px-4 py-4 sm:px-5">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-sm font-semibold tracking-tight">Priorização de projetos</span>
          <span className="text-xs text-muted-foreground">
            {step === 0
              ? 'Definição dos critérios'
              : step === 2
              ? 'Ponderação dos critérios'
              : step === 3
              ? 'Resultado TOPSIS'
              : 'Matriz de decisão'}
          </span>
        </div>
        <ol className="flex items-center gap-1.5" aria-label="Progresso">
          {STEPS.map((s, i) => (
            <li
              key={s.title}
              className={cn(
                'h-1 rounded-full transition-all duration-500 ease-out-soft',
                i <= step ? 'w-6 bg-foreground' : 'w-3 bg-border',
              )}
            >
              <span className="sr-only">{`${s.title}${i <= step ? ' — concluída' : ''}`}</span>
            </li>
          ))}
        </ol>
      </div>

      {step === 0 ? (
        <CriteriaTable criteria={demo.criteria} />
      ) : (
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Matriz do recorte UFPE">
          <table className="w-full min-w-[520px] border-collapse text-sm">
            <caption className="sr-only">
              Matriz de decisão com critérios, pesos e proximidade relativa
            </caption>
            <thead>
              <tr className={cn('transition-colors duration-500', highlight(0))}>
                <th scope="col" className="px-5 py-3 text-left text-xs font-normal text-muted-foreground">
                  Alternativa
                </th>
                {demo.criteria.map((criterion) => (
                  <th
                    key={criterion.name}
                    scope="col"
                    className="px-3 py-3 text-right align-bottom font-normal"
                  >
                    <span className="flex flex-col items-end gap-1">
                      <span title={criterion.name} className="text-xs font-medium text-foreground">{criterion.id}</span>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px]',
                          criterion.direction === 'maximize'
                            ? 'bg-foreground text-background'
                            : 'bg-muted text-muted-foreground',
                        )}
                      >
                        {criterion.direction === 'maximize' ? '↑ máx' : '↓ mín'}
                      </span>
                    </span>
                  </th>
                ))}
                {step >= 3 && (
                  <th scope="col" className="px-5 py-3 text-right text-xs font-medium">
                    C*
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {demo.alternatives.map((name, i) => {
                const score = result?.scores[i]
                const isTop =
                  step === 3 && result?.ranking.some((row) => row.alternative === name && row.rank === 1)
                return (
                  <tr
                    key={name}
                    className={cn(
                      'border-t border-border transition-colors',
                      highlight(1),
                      isTop && 'bg-subtle',
                    )}
                  >
                    <th scope="row" className="px-5 py-3 text-left text-[13px] font-medium whitespace-nowrap">
                      {name}
                    </th>
                    {demo.matrix[i].map((value, j) => (
                      <td key={j} className="px-3 py-3 text-right font-mono text-[13px] tabular-nums">
                        {value.toLocaleString('pt-BR')}
                      </td>
                    ))}
                    {step >= 3 && (
                      <td className="px-5 py-3 text-right font-mono text-[13px] tabular-nums">
                        <span className={cn(isTop && 'font-semibold')}>
                          {score == null ? '—' : formatNumber(score, 4)}
                        </span>
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
            {step >= 2 && (
              <tfoot>
                <tr className={cn('border-t border-border', highlight(2))}>
                  <th scope="row" className="px-5 py-3 text-left text-xs font-normal text-muted-foreground">
                    Peso
                  </th>
                  {weights.map((weight, j) => {
                    const pct = (weight / totalWeight) * 100
                    return (
                      <td key={j} className="px-3 py-3">
                        <div className="flex flex-col items-end gap-1.5">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={weight <= 5}
                              onClick={() => onAdjustWeight(j, -5)}
                              aria-label={`Diminuir peso de ${demo.criteria[j].name}`}
                              className="flex size-5 items-center justify-center rounded text-muted-foreground transition-all hover:bg-muted hover:text-foreground active:scale-90 disabled:pointer-events-none disabled:opacity-30"
                            >
                              <Minus className="size-3" />
                            </button>
                            <span
                              className="w-8 text-right font-mono text-[13px] tabular-nums"
                              aria-live="polite"
                            >{`${formatNumber(pct, 1)}%`}</span>
                            <button
                              type="button"
                              disabled={weight >= 60}
                              onClick={() => onAdjustWeight(j, 5)}
                              aria-label={`Aumentar peso de ${demo.criteria[j].name}`}
                              className="flex size-5 items-center justify-center rounded text-muted-foreground transition-all hover:bg-muted hover:text-foreground active:scale-90 disabled:pointer-events-none disabled:opacity-30"
                            >
                              <Plus className="size-3" />
                            </button>
                          </div>
                          <div className="h-1 w-full max-w-16 overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-foreground transition-[width] duration-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </td>
                    )
                  })}
                  {step >= 3 && <td className="px-5 py-3" />}
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}

      {step >= 3 && (
        <div className="border-t border-border px-5 py-5">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-medium">Ranking</span>
            <span className="font-mono text-[11px] text-muted-foreground">C* = D⁻ / (D⁺ + D⁻)</span>
          </div>
          {error ? (
            <div className="flex flex-col items-start gap-3">
              <Notice error>{error}</Notice>
              <Retry onClick={onRetry} />
            </div>
          ) : !result ? (
            <Loading>Calculando exemplo…</Loading>
          ) : (
            <ol
              className="relative"
              style={{ height: ROW_HEIGHT * demo.alternatives.length }}
              aria-label="Ranking das alternativas"
            >
              {demo.alternatives.map((name) => {
                const entry = result.ranking.find((row) => row.alternative === name)!
                const position = result.ranking.indexOf(entry)
                return (
                  <li
                    key={name}
                    className="absolute inset-x-0 flex items-center gap-4 transition-[transform,opacity] duration-700 ease-out-soft"
                    style={{ height: ROW_HEIGHT, transform: `translateY(${position * ROW_HEIGHT}px)` }}
                  >
                    <span className="w-6 font-mono text-xs text-muted-foreground">
                      {String(entry.rank).padStart(2, '0')}
                    </span>
                    <span className={cn('w-32 text-[13px]', entry.rank === 1 && 'font-semibold')}>
                      {name}
                    </span>
                    <span
                      className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
                      aria-hidden="true"
                    >
                      <span
                        className={cn(
                          'absolute inset-y-0 left-0 rounded-full transition-[width] duration-700 ease-out-soft',
                          entry.rank === 1 ? 'bg-chart-accent' : 'bg-chart-base',
                        )}
                        style={{ width: `${(entry.score ?? 0) * 100}%` }}
                      />
                    </span>
                  </li>
                )
              })}
            </ol>
          )}
        </div>
      )}
    </div>
  )
}

function CriteriaTable({ criteria }: { criteria: Demo['criteria'] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">Critérios de avaliação e direção de otimização</caption>
        <thead>
          <tr>
            <th scope="col" className="px-5 py-3 text-left text-xs font-normal text-muted-foreground">
              Critério
            </th>
            <th scope="col" className="px-5 py-3 text-right text-xs font-normal text-muted-foreground">
              Direção
            </th>
            <th scope="col" className="px-5 py-3 text-right text-xs font-normal text-muted-foreground">
              Unidade
            </th>
          </tr>
        </thead>
        <tbody>
          {criteria.map((criterion) => (
            <tr key={criterion.name} className="border-t border-border">
              <th scope="row" className="px-5 py-3 text-left text-[13px] font-medium">
                {criterion.name}
              </th>
              <td className="px-5 py-3 text-right">
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded px-2 py-1 font-mono text-xs',
                    criterion.direction === 'maximize'
                      ? 'bg-foreground text-background'
                      : 'bg-muted text-muted-foreground',
                  )}
                >
                  {criterion.direction === 'maximize' ? '↑ Maximizar' : '↓ Minimizar'}
                </span>
              </td>
              <td className="px-5 py-3 text-right font-mono text-xs text-muted-foreground">
                {ufpeUnitLabel(criterion.id, criterion.unit)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
