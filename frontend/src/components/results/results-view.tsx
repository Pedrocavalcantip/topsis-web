'use client'

import { useCallback, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { ArrowLeft, Download } from 'lucide-react'
import { cn } from '@/lib/utils'
import { buttonPrimary, buttonSecondary, eyebrow } from '@/components/decision/ui'
import { sameDecision } from '@/lib/api'
import { displayWarnings } from '@/lib/result-views'
import { useDecision } from '@/lib/decision-store'
import type { ScientificData } from '@/lib/scientific-data'
import { comparePublished, ufpeUnitLabel } from '@/lib/ufpe-study'
import { ButtonLink, Loading, Notice } from '@/components/ui'
import { RankingTab } from './ranking-tab'
import { WEIGHT_METHODS } from '@/lib/decision'
import { ChartsTab } from './charts-tab'
import { SensitivityTab } from './sensitivity-tab'
import { ExportTab } from './export-tab'
import { StepsTab } from './steps-tab'

const TABS = [
  { id: 'ranking', label: 'Ranking' },
  { id: 'passo-a-passo', label: 'Passo a passo' },
  { id: 'graficos', label: 'Gráficos' },
  { id: 'sensibilidade', label: 'Sensibilidade' },
  { id: 'exportar', label: 'Exportar' },
] as const

type TabId = (typeof TABS)[number]['id']

function subscribeHash(listener: () => void) {
  window.addEventListener('hashchange', listener)
  return () => window.removeEventListener('hashchange', listener)
}

function getTab(): TabId {
  const hash = window.location.hash.slice(1)
  return TABS.find((tab) => tab.id === hash)?.id ?? 'ranking'
}

export function ResultsView({
  original,
  published,
  information,
}: {
  original: ScientificData['original']
  published: ScientificData['published']
  information: ScientificData['criteria']
}) {
  const { ready, result, draft, storageMessage } = useDecision()
  const active = useSyncExternalStore<TabId>(subscribeHash, getTab, () => 'ranking')
  const [direction, setDirection] = useState<'forward' | 'back'>('forward')
  const [indicator, setIndicator] = useState({ left: 0, width: 0 })
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const listRef = useRef<HTMLDivElement>(null)
  const panelTopRef = useRef<HTMLDivElement>(null)

  const select = useCallback(
    (id: TabId, focus = false) => {
      const from = TABS.findIndex((t) => t.id === active)
      const to = TABS.findIndex((t) => t.id === id)
      if (from === to) return
      setDirection(to > from ? 'forward' : 'back')
      window.history.replaceState(window.history.state, '', `#${id}`)
      window.dispatchEvent(new Event('hashchange'))
      if (focus) tabRefs.current[id]?.focus({ preventScroll: true })
      const top = panelTopRef.current?.getBoundingClientRect().top ?? 0
      if (top < 66) panelTopRef.current?.scrollIntoView({ behavior: 'auto', block: 'start' })
    },
    [active],
  )

  useLayoutEffect(() => {
    const update = () => {
      const el = tabRefs.current[active]
      const list = listRef.current
      if (!el || !list) return
      setIndicator({ left: el.offsetLeft, width: el.offsetWidth })
      const overflowLeft = el.offsetLeft - list.scrollLeft
      if (overflowLeft < 0 || overflowLeft + el.offsetWidth > list.clientWidth) {
        list.scrollTo({ left: el.offsetLeft - 16, behavior: 'auto' })
      }
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [active, ready, result])

  const onKeyDown = (e: React.KeyboardEvent) => {
    const i = TABS.findIndex((t) => t.id === active)
    if (e.key === 'ArrowRight') select(TABS[(i + 1) % TABS.length].id, true)
    else if (e.key === 'ArrowLeft') select(TABS[(i - 1 + TABS.length) % TABS.length].id, true)
    else if (e.key === 'Home') select(TABS[0].id, true)
    else if (e.key === 'End') select(TABS[TABS.length - 1].id, true)
    else return
    e.preventDefault()
  }

  if (!ready || !result) {
    return (
      <section className="flex w-full site-container flex-col items-start gap-6 py-20">
        {!ready ? (
          <Loading>Recuperando o último cálculo…</Loading>
        ) : (
          <>
            <h1 className="text-4xl font-semibold tracking-tight">Nenhum cálculo disponível</h1>
            {storageMessage && <Notice>{storageMessage}</Notice>}
            <p className="text-sm text-muted-foreground">
              Preencha uma decisão ou carregue um exemplo para calcular o ranking.
            </p>
            <ButtonLink href="/decisao">Ir para a decisão</ButtonLink>
          </>
        )}
      </section>
    )
  }

  const isOriginal =
    sameDecision(result.decision, original) &&
    draft.criteria.every((criterion) =>
      information.some(
        (item) =>
          item.id === criterion.id &&
          item.name === criterion.name &&
          ufpeUnitLabel(item.id, item.unit) === ufpeUnitLabel(criterion.id, criterion.unit),
      ),
    )
  const comparison = isOriginal ? comparePublished(result.ranking, published) : []
  const inputIndex = new Map(result.decision.alternatives.map((alternative, index) => [alternative, index]))
  const ranked = result.ranking.map((entry) => {
    const index = inputIndex.get(entry.alternative)!
    return { ...entry, dPlus: result.distances_positive[index], dMinus: result.distances_negative[index] }
  })
  const benefits = result.decision.directions.filter((item) => item === 'maximize').length
  const noDifference = result.status === 'indistinguishable'

  return (
    <div className="flex site-container flex-col">
      <section className="flex flex-col gap-8 pb-10 pt-16 md:pt-24 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex max-w-2xl flex-col gap-5">
          <span className={cn(eyebrow, 'animate-rise')}>
            {isOriginal ? 'Resultados · Estudo UFPE' : 'Resultados'}
          </span>
          <h1
            className="animate-rise text-balance text-5xl font-semibold leading-[0.98] tracking-tight md:text-6xl"
            style={{ animationDelay: '80ms' }}
          >
            O ranking da decisão.
          </h1>
          <p
            className="animate-rise text-pretty text-[15px] leading-relaxed text-muted-foreground md:text-base"
            style={{ animationDelay: '160ms' }}
          >
            Explore a classificação, os gráficos, a memória de cálculo e a sensibilidade aos pesos.
          </p>
        </div>
        <div className="flex animate-rise flex-wrap gap-2" style={{ animationDelay: '240ms' }}>
          <Link href="/decisao" className={buttonSecondary}>
            <ArrowLeft className="size-3.5" />
            Editar decisão
          </Link>
          <button type="button" className={buttonPrimary} onClick={() => select('exportar', true)}>
            <Download className="size-3.5" />
            Exportar
          </button>
        </div>
      </section>

      <dl
        className="grid animate-rise grid-cols-2 border-y border-border md:grid-cols-4"
        style={{ animationDelay: '300ms' }}
      >
        {[
          ['Alternativas', ranked.length],
          [
            'Critérios',
            `${draft.criteria.length} · ${draft.criteria.length - benefits} custo, ${benefits} benefício`,
          ],
          ['Normalização', 'Vetorial'],
          ['Pesos', `${WEIGHT_METHODS[draft.weightMode]} · Σ 100%`],
        ].map(([label, value], i) => (
          <div
            key={label}
            className={cn(
              'flex flex-col gap-1 py-4',
              i % 2 === 1 && 'border-l border-border pl-5',
              i >= 2 && 'border-t border-border md:border-t-0',
              i === 2 && 'md:border-l md:pl-5',
            )}
          >
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="text-sm font-medium">{value}</dd>
          </div>
        ))}
      </dl>

      {storageMessage && (
        <div className="my-4">
          <Notice>{storageMessage}</Notice>
        </div>
      )}
      <div ref={panelTopRef} className="scroll-mt-16" />
      <div className="sticky top-[66px] z-40 -mx-5 bg-background/90 px-5 backdrop-blur-md md:-mx-8 md:px-8 xl:-mx-12 xl:px-12">
        <div
          ref={listRef}
          role="tablist"
          aria-label="Seções do resultado"
          onKeyDown={onKeyDown}
          className="relative flex overflow-x-auto border-b border-border [scrollbar-width:none]"
        >
          {TABS.map((tab, i) => {
            const selected = tab.id === active
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[tab.id] = el
                }}
                type="button"
                role="tab"
                id={`tab-${tab.id}`}
                aria-selected={selected}
                aria-controls={`panel-${tab.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => select(tab.id)}
                className={cn(
                  'group relative flex h-14 shrink-0 items-center gap-2 pr-7 text-sm transition-colors duration-200 focus-visible:outline-none',
                  selected ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <span
                  className={cn(
                    'font-mono text-[11px] transition-colors',
                    selected ? 'text-foreground' : 'text-muted-foreground/60',
                  )}
                >
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="rounded-sm group-focus-visible:ring-2 group-focus-visible:ring-ring/50">
                  {tab.label}
                </span>
              </button>
            )
          })}
          <span
            aria-hidden="true"
            className="absolute bottom-0 h-0.5 bg-foreground transition-all duration-500 ease-out-soft"
            style={{ left: indicator.left, width: Math.max(indicator.width - 28, 0) }}
          />
        </div>
      </div>

      {TABS.filter((tab) => tab.id !== active).map((tab) => (
        <div key={tab.id} id={`panel-${tab.id}`} role="tabpanel" aria-labelledby={`tab-${tab.id}`} hidden />
      ))}
      <div
        key={active}
        role="tabpanel"
        id={`panel-${active}`}
        aria-labelledby={`tab-${active}`}
        tabIndex={0}
        className={cn(
          'glass-results-panel pb-24 pt-10 md:pt-14',
          direction === 'forward' ? 'animate-step-forward' : 'animate-step-back',
        )}
      >
        {active === 'ranking' && (
          <RankingTab
            ranked={ranked}
            comparison={comparison}
            noDifference={noDifference}
            warnings={displayWarnings(result)}
            capacity={draft.capacity}
            onNavigate={(tab) => select(tab, true)}
          />
        )}
        {active === 'passo-a-passo' && <StepsTab result={result} criteria={draft.criteria} />}
        {active === 'graficos' && <ChartsTab result={result} criteria={draft.criteria} />}
        {active === 'sensibilidade' && <SensitivityTab result={result} criteria={draft.criteria} />}
        {active === 'exportar' && <ExportTab result={result} draft={draft} />}
      </div>
    </div>
  )
}

export type { TabId }
