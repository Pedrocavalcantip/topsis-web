import type { Metadata } from 'next'
import { StudyHero } from '@/components/study/study-hero'
import { ProcessShift } from '@/components/study/process-shift'
import { StudyData } from '@/components/study/study-data'
import { Reproduction } from '@/components/study/reproduction'
import { getScientificData } from '@/lib/scientific-data'
import { Reference } from '@/components/study/reference'

export const metadata: Metadata = {
  title: 'Estudo UFPE — Topsis',
  description:
    'Priorização de 15 projetos de construção da SINFRA/UFPE com TOPSIS: contexto, dados originais, ranking publicado e reprodução do estudo de Nascimento, Almeida-Filho e Palha (2023).',
}

export default async function Page() {
  const data = await getScientificData()
  return (
    <div>
      <StudyHero data={data} />
      <ProcessShift projects={data.original.alternatives} published={data.published} />
      <StudyData data={data} />
      <Reproduction original={data.original} published={data.published} />
      <Reference />
    </div>
  )
}
