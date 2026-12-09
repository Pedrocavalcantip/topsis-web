import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { HeroPlot } from './hero-plot'

const TITLE_LINES = ['Múltiplos critérios', 'Uma decisão']

export function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="flex min-h-[calc(100svh-66px)] site-container flex-col"
    >
      <div className="grid flex-1 items-center gap-14 py-16 lg:content-center lg:items-stretch lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16 lg:py-10">
        <div className="flex flex-col gap-8">
          <div className="flex flex-col gap-8 lg:flex-1 lg:justify-center">
            <h1
              id="hero-title"
              className="text-[44px] font-semibold leading-[1.02] tracking-[-0.035em] text-balance sm:text-6xl lg:text-[72px]"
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
              className="max-w-md animate-rise text-base leading-relaxed text-muted-foreground text-pretty"
              style={{ animationDelay: '440ms' }}
            >
              O TOPSIS é um método de apoio à decisão que compara alternativas considerando diferentes critérios e suas importâncias.
            </p>
          </div>

          <div className="flex animate-rise flex-wrap items-center gap-3" style={{ animationDelay: '540ms' }}>
            <Link
              href="/decisao"
              className="glass-press group inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-[scale,background-color] duration-200 hover:bg-primary/85"
            >
              Iniciar nova decisão
              <ArrowUpRight className="size-4 transition-transform duration-300 ease-out-soft group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="/sobre"
              className="glass-press inline-flex h-11 items-center rounded-lg border border-input px-5 text-sm font-medium transition-[scale,background-color,border-color] duration-200 hover:border-foreground/30 hover:bg-subtle"
            >
              Entender o método
            </Link>
          </div>
        </div>

        <div className="animate-rise lg:flex lg:h-full lg:items-end" style={{ animationDelay: '360ms' }}>
          <HeroPlot />
        </div>
      </div>

      <a
        href="#fluxo"
        className="group mb-8 flex w-fit items-center gap-3 self-center text-xs text-muted-foreground transition-colors hover:text-foreground lg:self-start"
      >
        <span className="relative block h-8 w-px overflow-hidden bg-border">
          <span className="absolute inset-0 animate-scroll-hint bg-foreground" />
        </span>
        Role para explorar o método
      </a>
    </section>
  )
}
