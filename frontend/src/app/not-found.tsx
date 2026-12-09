import { ButtonLink } from '@/components/ui'
export default function NotFound() {
  return (
    <section className="flex w-full site-container flex-col items-start gap-6 py-20">
      <h1 className="text-4xl font-semibold tracking-tight">Página não encontrada</h1>
      <ButtonLink href="/">Voltar ao início</ButtonLink>
    </section>
  )
}
