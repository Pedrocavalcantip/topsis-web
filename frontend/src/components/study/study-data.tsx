'use client'

import { useRef, useState } from 'react'
import { GlassIndicator } from '@/components/glass'
import { cn } from '@/lib/utils'
import { Reveal } from '@/components/reveal'
import { TypeTag } from '@/components/decision/ui'
import { formatNumber } from '@/lib/decision'
import type { ScientificData } from '@/lib/scientific-data'
import { STUDY_SCALES, ufpeUnitLabel } from '@/lib/ufpe-study'
import { SectionHeading } from './section-heading'

const TABS = [
  { id: 'criterios', label: 'Critérios e escalas' },
  { id: 'matriz', label: 'Matriz de decisão' },
  { id: 'ranking', label: 'Ranking publicado' },
] as const

type TabId = (typeof TABS)[number]['id']

export function StudyData({ data }: { data: ScientificData }) {
  const [tab, setTab] = useState<TabId>('criterios')
  const [direction, setDirection] = useState<'forward' | 'back'>('forward')
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const activeIndex = TABS.findIndex((t) => t.id === tab)

  const select = (index: number) => {
    const next = (index + TABS.length) % TABS.length
    setDirection(next >= activeIndex ? 'forward' : 'back')
    setTab(TABS[next].id)
    tabRefs.current[next]?.focus()
  }

  return (
    <section
      id="dados"
      aria-labelledby="dados-title"
      className="site-container scroll-mt-20 py-24"
    >
      <SectionHeading
        index="03"
        label="Dados do estudo"
        id="dados-title"
        title="Dados e resultados do estudo."
      />

      <Reveal delay={80} className="mt-12">
        <div
          role="tablist"
          aria-label="Dados do estudo"
          className="relative flex gap-6 overflow-x-auto border-b border-border"
          onKeyDown={(e) => {
            const next = {
              ArrowRight: activeIndex + 1,
              ArrowLeft: activeIndex - 1,
              Home: 0,
              End: TABS.length - 1,
            }[e.key]
            if (next === undefined) return
            e.preventDefault()
            select(next)
          }}
        >
          <GlassIndicator active={tab} underline />
          {TABS.map((t, i) => (
            <button
              key={t.id}
              ref={(el) => {
                tabRefs.current[i] = el
              }}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`panel-${t.id}`}
              tabIndex={tab === t.id ? 0 : -1}
              onClick={() => select(i)}
              className={cn(
                'group relative flex shrink-0 items-center gap-2 pb-4 text-sm transition-colors duration-200',
                tab === t.id ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {t.label}

            </button>
          ))}
        </div>

        {TABS.filter((item) => item.id !== tab).map((item) => (
          <div
            key={item.id}
            id={`panel-${item.id}`}
            role="tabpanel"
            aria-labelledby={`tab-${item.id}`}
            hidden
          />
        ))}
        <div
          key={tab}
          role="tabpanel"
          tabIndex={0}
          id={`panel-${tab}`}
          aria-labelledby={`tab-${tab}`}
          className={cn('pt-8', direction === 'forward' ? 'animate-step-forward' : 'animate-step-back')}
        >
          {tab === 'criterios' && <CriteriaTable criteria={data.criteria} />}
          {tab === 'matriz' && <MatrixTable data={data} />}
          {tab === 'ranking' && <RankingList published={data.published} />}
        </div>
      </Reveal>
    </section>
  )
}

const th = 'px-4 py-3 text-left text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground'

function CriteriaTable({ criteria }: { criteria: ScientificData['criteria'] }) {
  return (
    <div
      className="overflow-x-auto rounded-xl border border-border"
      tabIndex={0}
      role="region"
      aria-label="Critérios e escalas"
    >
      <table className="w-full min-w-[720px] border-collapse text-sm">
        <caption className="caption-bottom px-4 py-3 text-left text-xs text-muted-foreground">
          Fonte: Tabelas 1–8
        </caption>
        <thead className="bg-subtle">
          <tr className="border-b border-border">
            <th scope="col" className={cn(th, 'w-16')}>
              Código
            </th>
            <th scope="col" className={th}>
              Critério
            </th>
            <th scope="col" className={th}>
              Sentido
            </th>
            <th scope="col" className={th}>
              Escala
            </th>
            <th scope="col" className={cn(th, 'w-48')}>
              Peso
            </th>
          </tr>
        </thead>
        <tbody>
          {criteria.map((c, i) => (
            <tr
              key={c.id}
              className="group animate-rise border-b border-border transition-colors duration-200 last:border-0 hover:bg-subtle"
              style={{ animationDelay: `${i * 40}ms` }}
            >
              <td className="px-4 py-4 font-mono text-xs text-muted-foreground">{c.id}</td>
              <td className="px-4 py-4">
                <span className="flex flex-col gap-0.5">
                  <span className="font-medium">{c.name}</span>
                  <span className="text-xs text-muted-foreground">{ufpeUnitLabel(c.id, c.unit)}</span>
                </span>
              </td>
              <td className="px-4 py-4">
                <TypeTag type={c.direction === 'maximize' ? 'max' : 'min'} />
              </td>
              <td className="max-w-xs px-4 py-4 text-[13px] leading-relaxed text-muted-foreground">
                {STUDY_SCALES[c.id]}
              </td>
              <td className="px-4 py-4">
                <span className="flex items-center gap-3">
                  <span className="relative h-1 flex-1 overflow-hidden rounded-full bg-muted">
                    <span
                      className="absolute inset-y-0 left-0 rounded-full bg-chart-accent transition-[width] duration-700 ease-out-soft"
                      style={{ width: `${c.weight * 100}%` }}
                    />
                  </span>
                  <span className="w-12 text-right font-mono text-xs tabular-nums">
                    {formatNumber(c.weight * 100, 1)}%
                  </span>
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function MatrixTable({ data }: { data: ScientificData }) {
  const { original, criteria } = data
  const ranges = criteria.map((_, column) => {
    const values = original.matrix.map((row) => row[column])
    return { min: Math.min(...values), max: Math.max(...values) }
  })
  const [hover, setHover] = useState<{ row: number; col: number } | null>(null)
  return (
    <div
      className="overflow-x-auto rounded-xl border border-border"
      tabIndex={0}
      role="region"
      aria-label="Matriz original da Tabela 9"
      onMouseLeave={() => setHover(null)}
    >
      <table className="w-full min-w-[820px] border-collapse font-mono text-xs tabular-nums">
        <caption className="caption-bottom px-4 py-3 text-left font-sans text-xs text-muted-foreground">
          Fonte: Tabela 9
        </caption>
        <thead className="bg-subtle">
          <tr className="border-b border-border">
            <th scope="col" className={cn(th, 'font-sans')}>
              Projeto
            </th>
            {criteria.map((c, j) => (
              <th
                key={c.id}
                scope="col"
                className={cn(
                  'px-3 py-3 text-right font-normal transition-colors duration-200',
                  hover?.col === j ? 'bg-muted text-foreground' : 'text-muted-foreground',
                )}
              >
                <span className="flex flex-col items-end gap-1">
                  <span className="flex items-center gap-1.5">
                    {c.id}
                    <TypeTag
                      type={c.direction === 'maximize' ? 'max' : 'min'}
                      className="px-1 py-0 text-[9px]"
                    />
                  </span>
                  <span className="font-sans text-[10px] font-normal normal-case tracking-normal">
                    {ufpeUnitLabel(c.id, c.unit)}
                  </span>
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {original.alternatives.map((project, i) => (
            <tr key={project} className="border-b border-border last:border-0">
              <th
                scope="row"
                className={cn(
                  'px-4 py-2.5 text-left font-sans text-sm font-semibold transition-colors duration-200',
                  hover?.row === i ? 'bg-muted' : '',
                )}
              >
                {project}
              </th>
              {original.matrix[i].map((value, j) => {
                const { min, max } = ranges[j]
                const level = max === min ? 0.5 : (value - min) / (max - min)
                const crossed = hover && (hover.row === i || hover.col === j)
                const exact = hover && hover.row === i && hover.col === j
                return (
                  <td
                    key={j}
                    onMouseEnter={() => setHover({ row: i, col: j })}
                    className={cn(
                      'relative px-3 py-2.5 text-right transition-colors duration-200',
                      exact ? 'bg-chart-accent text-background' : crossed ? 'bg-subtle' : '',
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'absolute bottom-0 left-3 right-3 h-px origin-left bg-foreground/50 transition-opacity',
                        exact && 'opacity-0',
                      )}
                      style={{ transform: `scaleX(${0.08 + level * 0.92})` }}
                    />
                    {value.toLocaleString('pt-BR')}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function RankingList({ published }: { published: ScientificData['published'] }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border">
      <div className="flex items-center justify-between border-b border-border bg-subtle px-5 py-3">
        <span className={cn(th, 'px-0 py-0')}>Coeficiente de proximidade Cᵢ</span>
        <span className="text-xs text-muted-foreground">Fonte: Tabela 11</span>
      </div>
      <ol>
        {published.map((row, i) => (
          <li key={row.project}>
            <div
              className="group flex animate-rise items-center gap-5 border-b border-border px-5 py-3.5 transition-colors duration-200 hover:bg-subtle"
              style={{ animationDelay: `${i * 35}ms` }}
            >
              <span className="w-6 font-mono text-xs tabular-nums text-muted-foreground">
                {String(row.rank).padStart(2, '0')}
              </span>
              <span className={cn('w-10 font-semibold tracking-tight', i >= 3 && 'text-muted-foreground')}>
                {row.project}
              </span>
              <span className="relative h-1 flex-1 overflow-hidden rounded-full bg-muted">
                <span
                  className={cn(
                    'absolute inset-y-0 left-0 origin-left animate-[bar-grow_0.9s_cubic-bezier(0.2,0.7,0.2,1)_both] rounded-full',
                    i < 3
                      ? 'bg-chart-accent group-hover:chart-glow'
                      : 'bg-chart-base group-hover:bg-chart-ink',
                  )}
                  style={{ width: `${row.score * 100}%`, animationDelay: `${120 + i * 35}ms` }}
                />
              </span>
              <span className="w-20 text-right font-mono text-sm tabular-nums">
                {formatNumber(row.score, 5)}
              </span>
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}
