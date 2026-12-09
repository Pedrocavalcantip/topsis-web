'use client'
import { Notice, Retry } from '@/components/ui'

export default function PageError({ reset }: { reset: () => void }) {
  return (
    <section className="flex w-full site-container flex-col items-start gap-6 py-20">
      <h1 className="text-4xl font-semibold tracking-tight">Não foi possível abrir esta página</h1>
      <Notice error>Ocorreu um erro ao carregar os dados.</Notice>
      <Retry onClick={reset} />
    </section>
  )
}
