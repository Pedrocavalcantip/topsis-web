'use client'

import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Reveal, useInView } from '@/components/reveal'
import { formatNumber } from '@/lib/decision'
import type { ScientificData } from '@/lib/scientific-data'
import { ARTICLE_URL } from '@/components/site-footer'

export function OpenData({
  projects,
  published,
}: {
  projects: string[]
  published: ScientificData['published']
}) {
  const { ref, inView } = useInView<HTMLDivElement>()

  return (
    <section aria-labelledby="dados-title" className="site-container">
      <div className="border-t border-border py-20 md:py-28">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-16">
          <Reveal className="flex flex-col gap-6">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
              Estudo de caso · SINFRA/UFPE
            </p>
            <h2
              id="dados-title"
              className="text-3xl font-semibold tracking-[-0.03em] text-balance md:text-5xl"
            >
              Da teoria à prática.
            </h2>
            <p className="max-w-md text-base leading-relaxed text-muted-foreground text-pretty">
              Utilizamos como base uma aplicação real do TOPSIS na priorização de projetos de infraestrutura da UFPE, com referência
              aqui no site.
            </p>

            <dl className="grid max-w-md grid-cols-2 border-y border-border">
              <div className="flex flex-col gap-1 py-5 pr-5">
                <dt className="text-xs text-muted-foreground">Alternativas</dt>
                <dd className="text-2xl font-semibold tracking-tight">15 projetos</dd>
              </div>
              <div className="flex flex-col gap-1 border-l border-border py-5 pl-5">
                <dt className="text-xs text-muted-foreground">Critérios</dt>
                <dd className="text-2xl font-semibold tracking-tight">8 critérios</dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link
                href="/estudo-ufpe"
                className="group inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-[transform,background-color] duration-200 hover:bg-primary/85 active:scale-[0.97]"
              >
                Explorar estudo de caso
                <ArrowUpRight className="size-4 transition-transform duration-300 ease-out-soft group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
              <a
                href={ARTICLE_URL}
                target="_blank"
                rel="noreferrer"
                className="group link-underline inline-flex items-center gap-1 text-sm font-medium"
              >
                Ler artigo
                <ArrowUpRight className="size-3.5 transition-transform duration-300 ease-out-soft group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </a>
            </div>
          </Reveal>

          <Reveal delay={120}>
            <div ref={ref} className="overflow-hidden rounded-xl border border-border bg-card">
              <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-semibold tracking-tight">Ranking publicado</span>
                  <span className="text-xs text-muted-foreground">Três primeiras posições — Tabela 11</span>
                </div>
              </div>

              <ol>
                {published.map((p, i) => (
                  <li
                    key={p.project}
                    className="group flex items-center gap-5 border-b border-border px-5 py-5 transition-colors duration-300 hover:bg-subtle"
                  >
                    <span className="w-5 font-mono text-xs text-muted-foreground">{`0${i + 1}`}</span>
                    <span className="w-12 text-lg font-semibold tracking-tight">{p.project}</span>
                    <span className="relative h-1 flex-1 overflow-hidden rounded-full bg-muted">
                      <span
                        className="absolute inset-y-0 left-0 rounded-full bg-chart-accent transition-[width,background-color] duration-1000 ease-out-soft"
                        style={{
                          width: inView ? `${p.score * 100}%` : '0%',
                          transitionDelay: `${200 + i * 120}ms`,
                        }}
                      />
                    </span>
                    <span className="font-mono text-sm tabular-nums">{formatNumber(p.score, 5)}</span>
                  </li>
                ))}
              </ol>

              <div className="flex flex-col gap-3 border-b border-border px-5 py-5">
                <span className="text-xs text-muted-foreground">Alternativas avaliadas</span>
                <ul className="grid grid-cols-5 gap-1.5 sm:grid-cols-8 lg:grid-cols-5 xl:grid-cols-8">
                  {projects.map((p, i) => {
                    const rank = published.findIndex((t) => t.project === p)
                    return (
                      <li
                        key={p}
                        className={cn(
                          'flex h-8 items-center justify-center rounded-md font-mono text-[11px] transition-all duration-500 ease-out-soft',
                          rank >= 0
                            ? 'bg-chart-accent text-background'
                            : 'bg-muted text-muted-foreground hover:bg-border hover:text-foreground',
                          inView ? 'scale-100 opacity-100' : 'scale-90 opacity-0',
                        )}
                        style={{ transitionDelay: `${300 + i * 30}ms` }}
                        title={rank >= 0 ? `${rank + 1}ª posição` : undefined}
                      >
                        {p}
                      </li>
                    )
                  })}
                </ul>
              </div>

              <div className="flex items-center justify-between px-5 py-4 text-xs">
                <span className="text-muted-foreground">Nascimento et al. (2023)</span>
                <Link
                  href="/estudo-ufpe"
                  className="group link-underline inline-flex items-center gap-1 font-medium"
                >
                  Ver matriz completa
                  <ArrowUpRight className="size-3 transition-transform duration-300 ease-out-soft group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
