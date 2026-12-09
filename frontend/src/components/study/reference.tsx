'use client'

import { useState } from 'react'
import { ArrowUpRight, Check, Copy } from 'lucide-react'
import { Reveal } from '@/components/reveal'
import { CITATION, CITATION_TEXT, DOI_URL } from '@/lib/ufpe-study'

export function Reference() {
  const [status, setStatus] = useState<'idle' | 'copied' | 'error'>('idle')
  const copied = status === 'copied'

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(CITATION_TEXT)
      setStatus('copied')
    } catch {
      setStatus('error')
    }
  }

  return (
    <section
      id="referencia"
      aria-labelledby="referencia-title"
      className="site-container scroll-mt-20 pb-28 pt-24"
    >
      <Reveal>
        <div className="grid gap-10 border-t border-border pt-10 lg:grid-cols-[minmax(0,0.35fr)_minmax(0,1fr)]">
          <p className="flex items-start gap-3 text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
            <span className="font-mono tracking-normal text-foreground">05</span>
            <span aria-hidden="true" className="mt-2 h-px w-6 bg-border" />
            <span id="referencia-title">Referência científica</span>
          </p>

          <figure className="flex flex-col gap-8">
            <blockquote className="text-balance text-2xl font-semibold leading-[1.2] tracking-[-0.02em] md:text-[34px]">
              {CITATION.title}
            </blockquote>
            <figcaption className="flex flex-col gap-6">
              <p className="text-[15px] text-muted-foreground">
                {CITATION.authors} <span className="font-mono">({CITATION.year})</span>
              </p>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-border pt-6">
                <a
                  href={DOI_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="group link-underline inline-flex items-center gap-1.5 font-mono text-sm"
                >
                  doi.org/{CITATION.doi}
                  <ArrowUpRight className="size-3.5 transition-transform duration-300 ease-out-soft group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </a>
                <button
                  type="button"
                  onClick={copy}
                  className="inline-flex h-9 items-center gap-2 rounded-md border border-border px-3 text-[13px] text-muted-foreground transition-[color,border-color,transform] duration-200 hover:border-foreground/25 hover:text-foreground active:scale-[0.97]"
                >
                  <span className="relative size-3.5">
                    <Copy
                      className="absolute inset-0 size-3.5 transition-[opacity,transform] duration-300"
                      style={{ opacity: copied ? 0 : 1, transform: copied ? 'scale(0.6)' : 'scale(1)' }}
                      aria-hidden="true"
                    />
                    <Check
                      className="absolute inset-0 size-3.5 transition-[opacity,transform] duration-300"
                      style={{ opacity: copied ? 1 : 0, transform: copied ? 'scale(1)' : 'scale(0.6)' }}
                      aria-hidden="true"
                    />
                  </span>
                  <span aria-live="polite">
                    {copied
                      ? 'Citação copiada'
                      : status === 'error'
                      ? 'Falha ao copiar · tentar novamente'
                      : 'Copiar citação'}
                  </span>
                </button>
              </div>
            </figcaption>
          </figure>
        </div>
      </Reveal>
    </section>
  )
}
