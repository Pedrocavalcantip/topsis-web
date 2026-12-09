'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Info, Pencil } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatNumber as fmt } from '@/lib/decision'
import { capacityCut } from '@/lib/result-views'
import type { RankingEntry } from '@/lib/api'
import type { ComparisonRow } from '@/lib/ufpe-study'
import { buttonGhost } from '@/components/decision/ui'
import type { TabId } from './results-view'
import { UfpeComparison } from './ufpe-comparison'

export function useMounted(delay = 60) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setMounted(true), delay)
    return () => clearTimeout(t)
  }, [delay])
  return mounted
}

type Ranked = RankingEntry & { dPlus: number; dMinus: number }

export function RankingTab({
  ranked,
  comparison,
  noDifference,
  warnings,
  capacity,
  onNavigate,
}: {
  ranked: Ranked[]
  comparison: ComparisonRow[]
  noDifference: boolean
  warnings: string[]
  capacity?: number | null
  onNavigate: (id: TabId) => void
}) {
  const best = ranked[0]
  const runnerUp = ranked[1]
  const mounted = useMounted()
  const [hovered, setHovered] = useState<string | null>(null)
  const shared = !noDifference && best.tied
  const cut = capacityCut(ranked, capacity)
  const [selected, setSelected] = useState<string | null>(null)
  const active = hovered ?? selected
  const toggle = (id: string) => setSelected((previous) => previous === id ? null : id)

  return (
    <div className="flex flex-col gap-16">
      <section aria-labelledby="best-title" className="grid gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="flex flex-col gap-8 min-w-0 lg:col-span-7">
          <div className="flex flex-col gap-3">
            <span className="text-xs text-muted-foreground">
              {noDifference
                ? 'Ausência de diferenciação'
                : shared
                ? 'Primeira posição compartilhada'
                : 'Melhor alternativa'}
            </span>
            <div className="flex flex-wrap items-baseline gap-4">
              <h2
                id="best-title"
                className={cn(
                  'break-words font-semibold tracking-tighter [overflow-wrap:anywhere]',
                  noDifference || shared ? 'text-3xl md:text-5xl' : 'text-6xl md:text-8xl',
                )}
              >
                {noDifference
                  ? 'Alternativas indistinguíveis'
                  : shared
                  ? ranked
                      .filter((item) => item.rank === 1)
                      .map((item) => item.alternative)
                      .join(' · ')
                  : best.alternative}
              </h2>
              {!noDifference && !shared && (
                <span className="rounded-md bg-foreground px-2 py-1 font-mono text-[11px] text-background">
                  1º lugar
                </span>
              )}
            </div>
          </div>

          {noDifference ? (
            <p className="max-w-lg text-sm text-muted-foreground">
              Os ideais coincidem. Os coeficientes são indefinidos e as alternativas compartilham a posição 1.
            </p>
          ) : (
            !shared &&
            best.score !== null && (
              <div className="flex flex-col gap-2">
                <span className="text-xs text-muted-foreground">Coeficiente de proximidade (C*)</span>
                <p className="font-mono text-5xl tracking-tight md:text-6xl">{fmt(best.score)}</p>
                {runnerUp?.score != null && (
                  <p className="text-sm text-muted-foreground">
                    +{fmt(best.score - runnerUp.score, 3)} em relação a {runnerUp.alternative}, na segunda
                    posição.
                  </p>
                )}
              </div>
            )
          )}

          {!noDifference && (
            <div className="flex flex-col gap-3" aria-hidden="true">
              <div className="relative mx-3 h-10">
                <div className="absolute inset-x-0 top-1/2 h-px bg-border" />
                {ranked.map((alt, i) => (
                  <div
                    key={alt.alternative}
                    className="absolute top-0 flex h-full -translate-x-1/2 flex-col items-center transition-[left] duration-1000 ease-out-soft"
                    style={{
                      left: mounted ? `${(alt.score ?? 0) * 100}%` : '0%',
                      transitionDelay: `${Math.min(i, 10) * 120}ms`,
                    }}
                  >
                    <span
                      className={cn(
                        'font-mono text-[10px]',
                        i === 0 ? 'text-foreground' : 'text-muted-foreground',
                      )}
                    >
                      <span className={cn('block max-w-14 truncate', ranked.length > 4 && 'sr-only')}>
                        {alt.alternative}
                      </span>
                    </span>
                    <span
                      className={cn(
                        'mt-1.5 size-2.5 rounded-full ring-4 ring-background',
                        i === 0 ? 'chart-glow bg-chart-accent' : 'bg-chart-base',
                      )}
                    />
                  </div>
                ))}
              </div>
              <div className="flex justify-between font-mono text-[10px] text-muted-foreground">
                <span>0 · anti-ideal</span>
                <span>0,5</span>
                <span>1 · ideal</span>
              </div>
            </div>
          )}
          <p className="flex max-w-lg gap-2.5 text-pretty text-[13px] leading-relaxed text-muted-foreground">
            <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />O coeficiente mede a proximidade
            relativa ao ideal neste conjunto de alternativas. Ele expressa uma distância relativa, sem
            interpretação probabilística.
          </p>
        </div>

        <div className="flex flex-col min-w-0 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-foreground pb-3">
            <h3 className="text-sm font-medium">Classificação completa</h3>
            <span className="font-mono text-[11px] text-muted-foreground">C* · D⁺ · D⁻</span>
          </div>
          {capacity != null && (
            <p className="border-b border-border py-3 text-xs text-muted-foreground">
              Capacidade: {capacity} {capacity === 1 ? 'alternativa' : 'alternativas'} por ciclo.
              {noDifference ? ' Sem corte por prioridade porque os ideais coincidem.' :
                !cut ? ' Toda a classificação está dentro da capacidade.' : ''}
            </p>
          )}
          <ol>
            {ranked.map((alt, i) => (
              <li
                key={alt.alternative}
                onMouseEnter={() => setHovered(alt.alternative)}
                onMouseLeave={() => setHovered(null)}
                className={cn(
                  'group flex flex-col gap-3 border-b border-border py-5 transition-[opacity,padding] duration-300 ease-out-soft hover:pl-2',
                  active && active !== alt.alternative && 'bg-subtle/40',
                  cut && i >= cut.start && i < cut.end && 'border-l-2 border-foreground pl-2',
                  cut && i === cut.start && 'border-t-2 border-t-foreground',
                )}
              >
                {cut?.start === i && (
                  <p className="text-xs font-medium">
                    {cut.end === cut.start ? 'Corte de capacidade' :
                      `Empate no corte · ${capacity! - cut.start} vaga(s) para ${cut.end - cut.start} alternativas`}
                  </p>
                )}
                <div className="flex items-baseline gap-4">
                  <span className="w-6 font-mono text-xs text-muted-foreground">
                    {String(alt.rank).padStart(2, '0')}
                  </span>
                  <span className="min-w-0 flex-1 break-words text-lg font-semibold tracking-tight">
                    {alt.alternative}
                    {alt.tied && (
                      <span className="ml-2 text-xs font-normal text-muted-foreground">Empate</span>
                    )}
                  </span>
                  <span className="font-mono text-sm">
                    {alt.score === null ? 'Não definido' : fmt(alt.score)}
                  </span>
                </div>
                <div className="flex items-center gap-4 pl-10">
                  <div aria-hidden="true" className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
                    {!noDifference && (
                      <div
                        className={cn(
                          'h-full rounded-full transition-[width,background-color] duration-1000 ease-out-soft',
                          alt.rank === 1 || active === alt.alternative
                            ? 'bg-chart-accent'
                            : 'bg-chart-ink/45',
                        )}
                        style={{
                          width: mounted ? `${(alt.score ?? 0) * 100}%` : '0%',
                          transitionDelay: `${200 + Math.min(i, 10) * 120}ms`,
                        }}
                      />
                    )}
                  </div>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {fmt(alt.dPlus, 4)} · {fmt(alt.dMinus, 4)}
                  </span>
                </div>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-4">
            <Link href="/decisao" className={buttonGhost}>
              <Pencil className="size-3.5" />
              Editar decisão
            </Link>
            <button type="button" className={buttonGhost} onClick={() => onNavigate('passo-a-passo')}>
              Ver o cálculo
              <ArrowRight className="size-3.5" />
            </button>
          </div>
        </div>
      </section>

      {warnings.length > 0 && (
        <details
          className="rounded-lg border border-border px-4 py-3 text-sm"
          open={noDifference || undefined}
        >
          <summary className="cursor-pointer">Avisos do cálculo ({warnings.length})</summary>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-muted-foreground">
            {warnings.map((warning, index) => (
              <li key={index}>{warning}</li>
            ))}
          </ul>
        </details>
      )}

      {!noDifference && (
        <BarChart ranked={ranked} mounted={mounted} hovered={active} setHovered={setHovered} selected={selected} onSelect={toggle} />
      )}

      {comparison.length > 0 && <UfpeComparison rows={comparison} mounted={mounted} />}
    </div>
  )
}

export function BarChart({
  ranked,
  mounted,
  hovered: sharedHover,
  setHovered,
  selected,
  onSelect,
}: {
  ranked: Ranked[]
  mounted: boolean
  hovered: string | null
  setHovered: (id: string | null) => void
  selected: string | null
  onSelect: (id: string) => void
}) {
  const [focused, setFocused] = useState<string | null>(null)
  const hovered = focused ?? sharedHover
  const [metric, setMetric] = useState<'closeness' | 'distances'>('closeness')
  const ticks = [0, 0.25, 0.5, 0.75, 1]
  const max = ranked.reduce((value, row) => Math.max(value, row.dPlus, row.dMinus), 0)
  const distMax = max || 1
  const tickLabel = (value: number) =>
    metric === 'closeness'
      ? fmt(value, 2)
      : distMax < 0.001
      ? value.toLocaleString('pt-BR', { notation: 'scientific', maximumFractionDigits: 2 })
      : value.toLocaleString('pt-BR', { maximumSignificantDigits: 3 })

  return (
    <section aria-labelledby="chart-title" className="flex flex-col gap-6 border-t border-border pt-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h3 id="chart-title" className="text-xl font-semibold tracking-tight">
            Comparação entre alternativas
          </h3>
          <p className="text-sm text-muted-foreground">
            Passe o cursor ou foque uma barra para ver os valores.
          </p>
        </div>
        <div role="group" aria-label="Métrica do gráfico" className="flex rounded-lg bg-muted p-1">
          {(
            [
              ['closeness', 'Coeficiente C*'],
              ['distances', 'Distâncias D⁺ / D⁻'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={metric === id}
              onClick={() => setMetric(id)}
              className={cn(
                'h-8 rounded-md px-3 text-xs transition-[background-color,color,box-shadow] duration-200',
                metric === id
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-label="Gráfico de barras por alternativa"
        className="overflow-x-auto"
      >
        <div
          className="relative flex h-80 gap-3 pt-2 sm:gap-4 xl:h-96"
          style={{ minWidth: ranked.length > 4 ? ranked.length * 70 + 55 : undefined }}
        >
          <div className="relative mb-8 w-11 shrink-0 font-mono text-[10px] text-muted-foreground">
            {ticks.map((tick) => (
              <span
                key={tick}
                className="absolute inset-x-0 translate-y-1/2 text-right leading-none"
                style={{ bottom: `${tick * 100}%` }}
              >
                {tickLabel(metric === 'closeness' ? tick : tick * distMax)}
              </span>
            ))}
          </div>
          <div className="relative flex flex-1 flex-col">
            <div className="pointer-events-none absolute inset-x-0 top-0 bottom-8 flex flex-col-reverse justify-between">
              {ticks.map((t) => (
                <div key={t} className={cn('h-px', t === 0 ? 'bg-foreground' : 'bg-border')} />
              ))}
            </div>
            <div className="relative flex flex-1 items-end justify-around gap-2 px-2 sm:gap-4 sm:px-4 xl:gap-6 xl:px-8">
              {ranked.map((alt, i) => {
                const dim = hovered && hovered !== alt.alternative
                return (
                  <button
                    key={alt.alternative}
                    type="button"
                    onMouseEnter={() => setHovered(alt.alternative)}
                    onMouseLeave={() => setHovered(null)}
                    onFocus={() => { setFocused(alt.alternative); setHovered(alt.alternative) }}
                    onClick={() => onSelect(alt.alternative)}
                    onBlur={() => { setFocused(null); setHovered(null) }}
                    aria-pressed={selected === alt.alternative}
                    aria-label={`${alt.alternative}: C* ${
                      alt.score === null ? 'Não definido' : fmt(alt.score)
                    }, D⁺ ${fmt(alt.dPlus, 4)}, D⁻ ${fmt(alt.dMinus, 4)}`}
                    className={cn(
                      'group relative flex h-full max-w-40 flex-1 items-end justify-center gap-1.5 transition-opacity duration-300 focus-visible:outline-offset-[-2px]',
                      dim && 'opacity-35',
                    )}
                  >
                    {metric === 'closeness' ? (
                      <span
                        className={cn(
                          'w-full rounded-t-md transition-[height,background-color] duration-700 ease-out-soft',
                          alt.rank === 1 || hovered === alt.alternative
                            ? 'bg-chart-accent group-hover:chart-glow'
                            : 'bg-chart-base group-hover:bg-chart-accent/70 group-focus-visible:bg-chart-accent/70',
                          hovered === alt.alternative && 'chart-glow',
                        )}
                        style={{
                          height: mounted ? `${(alt.score ?? 0) * 100}%` : '0%',
                          transitionDelay: `${Math.min(i, 10) * 90}ms`,
                        }}
                      />
                    ) : (
                      <>
                        <span
                          className={cn(
                            'w-1/2 rounded-t-md bg-chart-3/55 transition-[height,background-color] duration-700 ease-out-soft',
                            hovered === alt.alternative && 'bg-chart-3',
                          )}
                          style={{
                            height: `${(alt.dPlus / distMax) * 100}%`,
                            transitionDelay: `${Math.min(i, 10) * 90}ms`,
                          }}
                        />
                        <span
                          className={cn(
                            'w-1/2 rounded-t-md bg-chart-accent/75 transition-[height,background-color] duration-700 ease-out-soft',
                            hovered === alt.alternative && 'chart-glow bg-chart-accent',
                          )}
                          style={{
                            height: `${(alt.dMinus / distMax) * 100}%`,
                            transitionDelay: `${Math.min(i, 10) * 90 + 60}ms`,
                          }}
                        />
                      </>
                    )}
                    <span
                      className={cn(
                        'glass-tooltip pointer-events-none absolute z-10 flex max-w-48 flex-col gap-1 whitespace-nowrap rounded-lg px-3 py-2 text-left text-background shadow-lg transition-[opacity,transform] duration-200 ease-out-soft',
                        hovered === alt.alternative ? 'translate-y-0 opacity-100' : 'translate-y-1 opacity-0',
                        i === 0
                          ? 'left-0'
                          : i === ranked.length - 1
                          ? 'right-0'
                          : 'left-1/2 -translate-x-1/2',
                      )}
                      style={{ bottom: 'calc(100% - 3rem)' }}
                    >
                      <span className="truncate text-xs font-medium">{alt.alternative}</span>
                      <span className="font-mono text-[11px] opacity-80">
                        C* {alt.score === null ? 'Não definido' : fmt(alt.score)}
                      </span>
                      <span className="font-mono text-[11px] opacity-80">
                        D⁺ {fmt(alt.dPlus, 4)} · D⁻ {fmt(alt.dMinus, 4)}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
            <div className="flex h-8 items-end justify-around gap-2 px-2 sm:gap-4 sm:px-4 xl:gap-6 xl:px-8">
              {ranked.map((alt) => (
                <span
                  key={alt.alternative}
                  title={alt.alternative}
                  className="min-w-0 max-w-40 flex-1 truncate text-center text-sm font-medium"
                >
                  {alt.alternative}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {metric === 'distances' && (
        <div className="flex animate-page-in flex-wrap gap-5 text-xs text-muted-foreground">
          <span className="flex items-center gap-2">
            <span className="size-2.5 rounded-sm bg-chart-3" /> D⁺ · distância ao ideal (menor é melhor)
          </span>
          <span className="flex items-center gap-2">
            <span className="size-2.5 rounded-sm bg-chart-accent" /> D⁻ · distância ao anti-ideal (maior é
            melhor)
          </span>
        </div>
      )}
    </section>
  )
}
