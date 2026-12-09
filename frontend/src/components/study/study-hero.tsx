import Link from 'next/link'
import { ArrowDown } from 'lucide-react'
import type { ScientificData } from '@/lib/scientific-data'
import { StudyMatrix } from './study-matrix'

const TITLE_LINES = ['TOPSIS aplicado', 'à infraestrutura', 'da UFPE.']

const FACTS = [
  { value: '15', label: 'Projetos avaliados' },
  { value: '8', label: 'Critérios de avaliação' },
  { value: '2023', label: 'Ano de publicação' },
]

export function StudyHero({ data }: { data: ScientificData }) {
  return (
    <section
      aria-labelledby="study-title"
      className="flex min-h-[calc(100svh-66px)] site-container flex-col"
    >
      <div className="grid min-w-0 flex-1 items-center gap-14 py-16 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16 lg:py-10">
        <div className="flex flex-col gap-8">
          <p
            className="flex animate-rise items-center gap-3 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
            style={{ animationDelay: '40ms' }}
          >
            <span className="font-mono tracking-normal text-foreground">01</span>
            <span aria-hidden="true" className="h-px w-6 bg-border" />
            ESTUDO DE CASO · SINFRA/UFPE
          </p>

          <h1
            id="study-title"
            className="text-balance text-[44px] font-semibold leading-[1.02] tracking-[-0.035em] sm:text-6xl lg:text-[72px]"
          >
            {TITLE_LINES.map((line, i) => (
              <span key={line} className="block overflow-hidden pb-1">
                <span className="block animate-rise" style={{ animationDelay: `${120 + i * 90}ms` }}>
                  {line}
                </span>
              </span>
            ))}
          </h1>

          <p
            className="max-w-md animate-rise text-pretty text-base leading-relaxed text-muted-foreground"
            style={{ animationDelay: '440ms' }}
          >
            Como priorizar projetos de infraestrutura com recursos limitados? O estudo utiliza o TOPSIS para
            estabelecer uma ordem de elaboração dos projetos da universidade.
          </p>

          <dl
            className="grid max-w-md animate-rise grid-cols-3 border-y border-border"
            style={{ animationDelay: '540ms' }}
          >
            {FACTS.map((fact) => (
              <div
                key={fact.label}
                className="flex flex-col-reverse justify-end gap-1 py-5 pr-4 [&:not(:first-child)]:border-l [&:not(:first-child)]:pl-4"
              >
                <dt className="text-xs leading-snug text-muted-foreground">{fact.label}</dt>
                <dd className="font-mono text-3xl font-medium tracking-tight tabular-nums">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="animate-rise" style={{ animationDelay: '360ms' }}>
          <StudyMatrix data={data} />
        </div>
      </div>

      <Link
        href="#processo"
        className="group mb-8 flex w-fit items-center gap-3 self-center text-xs text-muted-foreground transition-colors hover:text-foreground lg:self-start"
      >
        <span className="relative block h-8 w-px overflow-hidden bg-border">
          <span className="absolute inset-0 animate-scroll-hint bg-foreground" />
        </span>
        Da fila ao ranking
        <ArrowDown className="size-3.5 transition-transform duration-300 ease-out-soft group-hover:translate-y-0.5" />
      </Link>
    </section>
  )
}
