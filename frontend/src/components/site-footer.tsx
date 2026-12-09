import { ArrowUpRight } from 'lucide-react'

export const ARTICLE_URL = 'https://doi.org/10.1155/2023/1414294'

export function SiteFooter() {
  return (
    <footer className="w-full bg-foreground text-background">
      <div className="site-container grid justify-items-center gap-4 py-6 text-center text-sm lg:grid-cols-[minmax(0,1fr)_1px_minmax(0,1.3fr)_minmax(0,1fr)] lg:items-center lg:gap-8 lg:text-left">
        <p>© 2026 — Sistemas de Apoio à Decisão</p>
        <span aria-hidden="true" className="hidden h-7 w-px bg-background/25 lg:block" />
        <p className="lg:text-center">Equipe: Pedro Cavalcanti — Felipe Coutinho</p>
        <a
          href={ARTICLE_URL}
          target="_blank"
          rel="noreferrer"
          className="group inline-flex items-center gap-1 font-medium text-background/80 transition-colors hover:text-background lg:justify-self-end"
        >
          Artigo científico
          <ArrowUpRight className="size-4 transition-transform duration-300 ease-out-soft group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </a>
      </div>
    </footer>
  )
}
