'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ArrowUpRight, Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Reveal, useInView } from '@/components/reveal'
import { calculateDecision, type TopsisInput, type TopsisResult } from '@/lib/api'
import { formatNumber as formatDecimal } from '@/lib/decision'
import type { ScientificData } from '@/lib/scientific-data'
import { comparePublished, REPRODUCTION_TOLERANCE } from '@/lib/ufpe-study'
import { Loading, Notice, Retry } from '@/components/ui'
import { SectionHeading } from './section-heading'

export function Reproduction({
  original,
  published,
}: {
  original: TopsisInput
  published: ScientificData['published']
}) {
  const [selected, setSelected] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<{ result?: TopsisResult; error?: string }>({})
  const { ref, inView } = useInView<HTMLDivElement>('0px 0px 120px 0px')

  useEffect(() => {
    if (!inView) return
    const controller = new AbortController()
    calculateDecision(original, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setState({ result })
      })
      .catch((failure: unknown) => {
        if (!controller.signal.aborted)
          setState({ error: failure instanceof Error ? failure.message : 'Falha no recálculo.' })
      })
    return () => controller.abort()
  }, [attempt, inView, original])

  const rows = state.result
    ? comparePublished(state.result.ranking, published).flatMap((row) =>
        row.computed === null || row.deviation === null
          ? []
          : [{ ...row, computed: row.computed, deviation: row.deviation }],
      )
    : []
  const focus = rows.find((row) => row.id === selected)
  const maxDeviation = rows.reduce((max, row) => Math.max(max, Math.abs(row.deviation)), 0)
  const range = Math.max(REPRODUCTION_TOLERANCE, maxDeviation)
  const toleranceOffset = (REPRODUCTION_TOLERANCE / range) * 50
  const summary = [
    {
      value: `${rows.filter((row) => row.computedRank === row.publishedRank).length}/${published.length}`,
      label: 'posições reproduzidas',
    },
    { value: formatDecimal(maxDeviation, 8), label: 'desvio absoluto máximo' },
    { value: formatDecimal(REPRODUCTION_TOLERANCE, 5), label: 'tolerância adotada' },
  ]

  return (
    <section
      id="reproducao"
      aria-labelledby="reproducao-title"
      className="site-container scroll-mt-20 py-24"
    >
      <SectionHeading
        index="04"
        label="Reprodução científica"
        id="reproducao-title"
        title="Reproduzindo os resultados científicos."
        description="Compare os resultados publicados no artigo com os calculados pelo Topsis, utilizando a matriz e os pesos originais."
      />

      <div ref={ref} className="mt-12">
        {state.error ? (
          <div className="flex flex-col items-start gap-3">
            <Notice error>{state.error}</Notice>
            <Retry
              onClick={() => {
                setState({})
                setAttempt((value) => value + 1)
              }}
            />
          </div>
        ) : !state.result ? (
          <Loading>Carregando recálculo UFPE…</Loading>
        ) : rows.length === 0 ? (
          <Notice error>O recálculo não retornou coeficientes definidos.</Notice>
        ) : (
          <>
            <Reveal delay={80}>
              <dl className="grid grid-cols-1 border-y border-border sm:grid-cols-3">
                {summary.map((item) => (
                  <div
                    key={item.label}
                    className="flex flex-col-reverse justify-end gap-1 py-6 sm:pr-6 sm:[&:not(:first-child)]:border-l sm:[&:not(:first-child)]:pl-6 [&:not(:first-child)]:border-t sm:[&:not(:first-child)]:border-t-0"
                  >
                    <dt className="text-xs text-muted-foreground">{item.label}</dt>
                    <dd className="font-mono text-3xl font-medium tracking-tight tabular-nums md:text-4xl">
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </Reveal>

            <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:gap-14">
              <Reveal delay={120} className="min-w-0">
                <div
                  className="overflow-x-auto rounded-xl border border-border"
                  tabIndex={0}
                  role="region"
                  aria-label="Comparação UFPE"
                >
                  <table className="w-full min-w-[560px] border-collapse text-sm">
                    <caption className="sr-only">
                      Comparação entre coeficientes publicados e recalculados
                    </caption>
                    <thead className="bg-subtle">
                      <tr className="border-b border-border text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                        <th scope="col" className="px-4 py-3 text-left font-medium">
                          Pos.
                        </th>
                        <th scope="col" className="px-4 py-3 text-left font-medium">
                          Projeto
                        </th>
                        <th scope="col" className="px-4 py-3 text-right font-medium">
                          Publicado
                        </th>
                        <th scope="col" className="px-4 py-3 text-right font-medium">
                          Calculado
                        </th>
                        <th scope="col" className="px-4 py-3 text-right font-medium">
                          Desvio
                        </th>
                        <th scope="col" className="px-4 py-3 text-right font-medium">
                          Validação
                        </th>
                      </tr>
                    </thead>
                    <tbody className="font-mono text-xs tabular-nums">
                      {rows.map((row, i) => {
                        const active = selected === row.id
                        const roundedDeviation = Number(row.deviation.toFixed(8))
                        return (
                          <tr
                            key={row.id}
                            onMouseEnter={() => setSelected(row.id)}
                            className={cn(
                              'cursor-default border-b border-border outline-none transition-colors duration-200 last:border-0 focus-visible:bg-muted',
                              active ? 'bg-subtle' : 'hover:bg-subtle',
                            )}
                          >
                            <td className="px-4 py-2.5 text-muted-foreground">
                              {String(row.publishedRank).padStart(2, '0')}
                            </td>
                            <th scope="row" className="px-4 py-2.5 text-left font-sans text-sm font-semibold">
                              <button
                                type="button"
                                aria-pressed={active}
                                onFocus={() => setSelected(row.id)}
                                onClick={() => setSelected(row.id)}
                              >
                                {row.id}
                              </button>
                            </th>
                            <td className="px-4 py-2.5 text-right text-muted-foreground">
                              {formatDecimal(row.published, 5)}
                            </td>
                            <td className="px-4 py-2.5 text-right">{formatDecimal(row.computed, 6)}</td>
                            <td className="px-4 py-2.5 text-right text-muted-foreground">
                              {roundedDeviation === 0 ? '' : roundedDeviation > 0 ? '+' : '−'}
                              {formatDecimal(Math.abs(roundedDeviation), 8)}
                            </td>
                            <td className="px-4 py-2.5 text-right">
                              {row.computedRank === row.publishedRank ? (
                                <span
                                  className={cn(
                                    'inline-flex size-5 items-center justify-center rounded-full bg-foreground text-background transition-transform duration-500 ease-out-soft',
                                    inView ? 'scale-100' : 'scale-0',
                                  )}
                                  style={{ transitionDelay: `${300 + i * 45}ms` }}
                                >
                                  <Check className="size-3" aria-hidden="true" />
                                  <span className="sr-only">Posição confirmada</span>
                                </span>
                              ) : (
                                row.computedRank ?? '—'
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </Reveal>

              <Reveal delay={200} className="flex min-w-0 flex-col gap-8">
                <figure className="flex flex-col gap-5 rounded-xl border border-border p-5">
                  <figcaption className="flex flex-col gap-1 text-xs sm:flex-row sm:items-center sm:justify-between">
                    <span className="font-medium">Desvios em relação ao artigo</span>
                    <span className="inline-flex items-center gap-2 text-muted-foreground">
                      <span aria-hidden="true" className="w-4 border-t border-dashed border-border" />
                      Limites de tolerância
                    </span>
                  </figcaption>
                  <div
                    className="relative h-48"
                    role="img"
                    aria-label={`Desvios entre valores publicados e recalculados, na escala de −${formatDecimal(
                      range,
                      8,
                    )} a +${formatDecimal(range, 8)}. Limites de tolerância em ±${formatDecimal(
                      REPRODUCTION_TOLERANCE,
                      8,
                    )}.`}
                  >
                    <span aria-hidden="true" className="absolute inset-y-0 left-1/2 w-px bg-foreground" />
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-0 w-px border-l border-dashed border-border"
                      style={{ left: `${50 - toleranceOffset}%` }}
                    />
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-0 w-px border-l border-dashed border-border"
                      style={{ left: `${50 + toleranceOffset}%` }}
                    />
                    {rows.map((row, i) => {
                      const x = 50 + (row.deviation / range) * 50
                      const active = selected === row.id
                      return (
                        <span
                          key={row.id}
                          aria-hidden="true"
                          className={cn(
                            'absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full transition-[left,transform,background-color] duration-700 ease-out-soft',
                            active ? 'chart-glow scale-[1.8] bg-chart-accent' : 'bg-chart-ink/60',
                          )}
                          style={{
                            left: inView ? `${x}%` : '50%',
                            top: `${((i + 0.5) / rows.length) * 100}%`,
                            transitionDelay: `${i * 30}ms`,
                          }}
                        />
                      )
                    })}
                  </div>
                  <div className="flex justify-between font-mono text-[10px] text-muted-foreground">
                    <span>−{formatDecimal(range, 8)}</span>
                    <span className="text-foreground">0</span>
                    <span>+{formatDecimal(range, 8)}</span>
                  </div>
                  <p className="min-h-10 border-t border-border pt-4 text-[13px] leading-relaxed text-muted-foreground">
                    {focus ? (
                      <>
                        <span className="font-semibold text-foreground">{focus.id}</span>
                        {' · Desvio absoluto: '}
                        <span className="font-mono text-foreground">
                          {formatDecimal(Math.abs(focus.deviation), 8)}
                        </span>
                      </>
                    ) : (
                      'Selecione um projeto na tabela para localizar seu desvio.'
                    )}
                  </p>
                </figure>

                <div className="flex flex-col gap-4">
                  <p className="text-pretty text-[15px] leading-relaxed text-muted-foreground">
                    Reproduza o estudo, explore os cálculos e simule diferentes prioridades.
                  </p>
                  <Link
                    href="/decisao?exemplo=ufpe"
                    className="group inline-flex h-11 w-fit items-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-[transform,background-color] duration-200 hover:bg-primary/85 active:scale-[0.97]"
                  >
                    Reproduzir estudo
                    <ArrowUpRight className="size-4 transition-transform duration-300 ease-out-soft group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </Reveal>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
