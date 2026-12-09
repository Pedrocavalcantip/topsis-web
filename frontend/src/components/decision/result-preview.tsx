'use client'

import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { formatNumber } from '@/lib/decision'
import type { RankingEntry } from '@/lib/api'
import { buttonPrimary } from './ui'

export function ResultPreview({ items }: { items: RankingEntry[] }) {
  return (
    <section
      aria-labelledby="preview-title"
      className="flex scroll-mt-24 flex-col gap-6 rounded-xl border border-foreground p-6 animate-page-in md:p-8"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-2">
          <span className="text-xs text-muted-foreground">Último cálculo</span>
          <h3 id="preview-title" className="text-2xl font-semibold tracking-tight">
            Ranking calculado.
          </h3>
        </div>
        <Link href="/resultado" className={buttonPrimary}>
          Abrir resultados
          <ArrowUpRight className="size-3.5" />
        </Link>
      </div>

      {items[0].score === null ? (
        <p className="text-sm text-muted-foreground">
          Coeficientes indefinidos. Todas as alternativas compartilham a posição 1.
        </p>
      ) : (
        <ol className="flex flex-col">
          {items.slice(0, 3).map((item, i) => (
            <li
              key={item.alternative}
              className="grid grid-cols-[24px_minmax(0,140px)_1fr_auto] items-center gap-2 sm:gap-4 border-b border-border py-3 animate-page-in last:border-b-0"
              style={{ animationDelay: `${i * 50}ms` }}
            >
              <span className="font-mono text-xs text-muted-foreground">
                {String(item.rank).padStart(2, '0')}
              </span>
              <span className="truncate font-medium">{item.alternative}</span>
              <span className="h-1 rounded-full bg-muted" aria-hidden="true">
                <span
                  className="block h-full rounded-full bg-chart-accent transition-[width,opacity] duration-700 ease-out-soft"
                  style={{ width: `${(item.score ?? 0) * 100}%` }}
                />
              </span>
              <span className="text-right font-mono text-sm tabular-nums">
                {item.score === null ? '—' : formatNumber(item.score, 5)}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
