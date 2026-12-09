'use client'

import Link from 'next/link'
import { ArrowUpRight, Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatNumber as fmt } from '@/lib/decision'
import { REPRODUCTION_TOLERANCE, type ComparisonRow } from '@/lib/ufpe-study'
import { buttonGhost } from '@/components/decision/ui'

export function UfpeComparison({ rows, mounted }: { rows: ComparisonRow[]; mounted: boolean }) {
  const total = rows.length
  const matches = rows.filter((row) => row.computedRank === row.publishedRank).length
  const maxDelta = rows.reduce((max, row) => Math.max(max, Math.abs(row.deviation ?? 0)), 0)

  return (
    <section aria-labelledby="ufpe-title" className="flex flex-col gap-8 border-t border-border pt-10">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex max-w-xl flex-col gap-2">
          <span className="text-xs text-muted-foreground">Cenário UFPE · SINFRA</span>
          <h3 id="ufpe-title" className="text-xl font-semibold tracking-tight">
            Comparação com os resultados publicados
          </h3>
          <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
            Matriz, direções e pesos originais. Coeficientes publicados na Tabela 11.
          </p>
        </div>
      </div>

      <dl className="grid grid-cols-1 border-y border-border sm:grid-cols-3">
        {[
          ['Posições coincidentes', `${matches} de ${total}`],
          ['Maior desvio |ΔC*|', fmt(maxDelta, 8)],
          ['Tolerância absoluta', fmt(REPRODUCTION_TOLERANCE, 5)],
        ].map(([label, value], i) => (
          <div
            key={label}
            className={cn(
              'flex flex-col gap-1 py-4',
              i > 0 && 'border-t border-border sm:border-l sm:border-t-0 sm:pl-5',
            )}
          >
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="font-mono text-sm">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Comparação com a Tabela 11">
        <table className="w-full min-w-[720px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-foreground text-left text-xs text-muted-foreground">
              <th scope="col" className="w-12 pb-3 font-normal">
                Pos.
              </th>
              <th scope="col" className="w-20 pb-3 font-normal">
                Projeto
              </th>
              <th scope="col" className="pb-3 pr-8 font-normal">
                <span className="flex items-center gap-4">
                  <span className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full border border-chart-ink" aria-hidden="true" />{' '}
                    Publicado
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-chart-accent" aria-hidden="true" /> Calculado
                  </span>
                </span>
                <span className="font-mono text-[10px]">0 a 1</span>
              </th>
              <th scope="col" className="pb-3 text-right font-normal">
                C* publicado
              </th>
              <th scope="col" className="pb-3 text-right font-normal">
                C* calculado
              </th>
              <th scope="col" className="pb-3 text-right font-normal">
                ΔC*
              </th>
              <th scope="col" className="pb-3 text-right font-normal">
                Artigo
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => {
              const delta = row.deviation
              const same = row.computedRank === row.publishedRank
              return (
                <tr key={row.id} className="group border-b border-border hover:bg-subtle">
                  <td className="py-3 font-mono text-xs text-muted-foreground">
                    {row.computedRank === null ? '—' : String(row.computedRank).padStart(2, '0')}
                  </td>
                  <th scope="row" className="py-3 text-left font-semibold tracking-tight">
                    <span className="flex items-center gap-2">{row.id}</span>
                  </th>
                  <td className="py-3 pr-8">
                    <div className="relative h-4" aria-hidden="true">
                      <span className="absolute inset-x-0 top-1/2 h-px bg-border" />
                      <span
                        className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-chart-ink bg-background transition-[left] duration-1000 ease-out-soft"
                        style={{
                          left: mounted ? `${row.published * 100}%` : '0%',
                          transitionDelay: `${i * 40}ms`,
                        }}
                      />
                      {row.computed !== null && (
                        <span
                          className="absolute top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-chart-accent transition-[left,filter] duration-1000 ease-out-soft group-hover:chart-glow"
                          style={{
                            left: mounted ? `${row.computed * 100}%` : '0%',
                            transitionDelay: `${i * 40 + 80}ms`,
                          }}
                        />
                      )}
                    </div>
                  </td>
                  <td className="py-3 text-right font-mono tabular-nums text-muted-foreground">
                    {fmt(row.published, 5)}
                  </td>
                  <td className="py-3 text-right font-mono tabular-nums">
                    {row.computed === null ? '—' : fmt(row.computed, 8)}
                  </td>
                  <td className="py-3 text-right font-mono text-xs tabular-nums text-muted-foreground">
                    {delta === null ? '—' : `${delta >= 0 ? '+' : '−'}${fmt(Math.abs(delta), 8)}`}
                  </td>
                  <td className="py-3 text-right">
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[11px]',
                        same ? 'text-muted-foreground' : 'border border-foreground/40',
                      )}
                    >
                      {same && <Check className="size-3" aria-hidden="true" />}
                      {row.publishedRank}º
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">ΔC* = calculado − publicado.</p>
        <Link href="/estudo-ufpe" className={buttonGhost}>
          Conhecer o estudo UFPE
          <ArrowUpRight className="size-3.5" />
        </Link>
      </div>
    </section>
  )
}
