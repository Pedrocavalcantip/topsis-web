import type { HTMLAttributes, ReactNode } from 'react'

type MathAttributes = HTMLAttributes<MathMLElement> & {
  display?: 'block' | 'inline'
  columnalign?: string
  rowspacing?: string
}

// React's DOM typings do not yet include native MathML elements.
declare module 'react' {
  // JSX augmentation requires React’s namespace.
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      math: MathAttributes
      mrow: MathAttributes
      mi: MathAttributes
      mn: MathAttributes
      mo: MathAttributes
      msub: MathAttributes
      msup: MathAttributes
      msubsup: MathAttributes
      mfrac: MathAttributes
      msqrt: MathAttributes
      munderover: MathAttributes
      mtable: MathAttributes
      mtr: MathAttributes
      mtd: MathAttributes
    }
  }
}

// Native MathML renders accessible fractions, roots and indices without dependencies.
const indexed = (letter: string, index: string) => <msub><mi>{letter}</mi><mi>{index}</mi></msub>
const signed = (letter: string, index: string, sign: string) => <msubsup><mi>{letter}</mi><mi>{index}</mi><mo>{sign}</mo></msubsup>
const sum = (index: string, limit: string, children: ReactNode) => <mrow>
  <munderover><mo>∑</mo><mrow><mi>{index}</mi><mo>=</mo><mn>1</mn></mrow><mi>{limit}</mi></munderover>{children}
</mrow>
const vector = (sign: string) => <mrow><msup><mi>A</mi><mo>{sign}</mo></msup><mo>=</mo><mo>(</mo>{signed('v', '1', sign)}<mo>,</mo><mo>…</mo><mo>,</mo>{signed('v', 'n', sign)}<mo>)</mo></mrow>
const distance = (sign: string) => <mrow>
  {signed('D', 'i', sign)}<mo>=</mo><msqrt>{sum('j', 'n', <msup><mrow><mo>(</mo>{indexed('v', 'ij')}<mo>−</mo>{signed('v', 'j', sign)}<mo>)</mo></mrow><mn>2</mn></msup>)}</msqrt>
</mrow>

type Kind = 'normalize' | 'weight' | 'ideal' | 'distance' | 'closeness' | 'ranking'
const labels: Record<Kind, string> = {
  normalize: 'r índice i j igual a x índice i j dividido pela raiz quadrada da soma de i igual a 1 até m de x índice i j ao quadrado.',
  weight: 'v índice i j igual a w índice j vezes r índice i j.',
  ideal: 'A mais é o vetor dos melhores valores ponderados de cada critério. A menos é o vetor dos piores valores ponderados.',
  distance: 'D índice i mais ou menos é a raiz quadrada da soma de j igual a 1 até n dos quadrados das diferenças entre v índice i j e o respectivo valor ideal v índice j mais ou menos.',
  closeness: 'C índice i estrela igual a D índice i menos dividido pela soma de D índice i mais com D índice i menos, para soma positiva.',
  ranking: 'Coeficiente C estrela em ordem decrescente.',
}

export function StageFormula({ kind }: { kind: Kind }) {
  let content: ReactNode
  switch (kind) {
    case 'normalize': content = <mrow>{indexed('r', 'ij')}<mo>=</mo><mfrac>{indexed('x', 'ij')}<msqrt>{sum('i', 'm', <msubsup><mi>x</mi><mi>ij</mi><mn>2</mn></msubsup>)}</msqrt></mfrac></mrow>; break
    case 'weight': content = <mrow>{indexed('v', 'ij')}<mo>=</mo>{indexed('w', 'j')}<mo>·</mo>{indexed('r', 'ij')}</mrow>; break
    case 'ideal': content = <mtable columnalign="left" rowspacing="0.6em"><mtr><mtd>{vector('+')}</mtd></mtr><mtr><mtd>{vector('−')}</mtd></mtr></mtable>; break
    case 'distance': content = <mtable columnalign="left" rowspacing="0.6em"><mtr><mtd>{distance('+')}</mtd></mtr><mtr><mtd>{distance('−')}</mtd></mtr></mtable>; break
    case 'closeness': content = <mrow>{signed('C', 'i', '*')}<mo>=</mo><mfrac>{signed('D', 'i', '−')}<mrow>{signed('D', 'i', '+')}<mo>+</mo>{signed('D', 'i', '−')}</mrow></mfrac></mrow>; break
    case 'ranking': content = <mrow><msubsup><mi>C</mi><mrow><mo>(</mo><mn>1</mn><mo>)</mo></mrow><mo>*</mo></msubsup><mo>≥</mo><msubsup><mi>C</mi><mrow><mo>(</mo><mn>2</mn><mo>)</mo></mrow><mo>*</mo></msubsup><mo>≥</mo><mo>…</mo><mo>≥</mo><msubsup><mi>C</mi><mrow><mo>(</mo><mi>m</mi><mo>)</mo></mrow><mo>*</mo></msubsup></mrow>; break
  }
  return <div className="flex flex-col gap-3">
    <math display="block" aria-label={labels[kind]} className="w-fit py-2 text-xl md:text-2xl">{content}</math>
    <p className="text-xs leading-relaxed text-muted-foreground">
      {kind === 'ranking' ? '(1), (2), …, (m) indicam as posições na ordenação decrescente.' : 'i: alternativa · j: critério · m: número de alternativas · n: número de critérios.'}
    </p>
  </div>
}
