// Descrições em português das Tabelas 2–8 e seção 3.2 do artigo.
// Fonte: https://doi.org/10.1155/2023/1414294. Entradas científicas permanecem nas fixtures.
export const UFPE_SCALE_DETAILS: Record<string, { title: string; rows: string[] }[]> = {
  A: [{ title: 'Impacto — Tabela 2', rows: [
    '1 · Mínimo: quase imperceptível nas atividades.',
    '2 · Baixo: leve insatisfação, defeito ou perda de desempenho.',
    '3 · Moderado: mau funcionamento, sem comprometer atividades.',
    '4 · Alto: grande insatisfação; equipamento inoperante compromete atividades.',
    '5 · Muito alto: urgência ou comprometimento das atividades-fim.',
  ] }],
  B: [{ title: 'Segurança — Tabela 3', rows: [
    '1 · Mínimo: risco quase imperceptível.',
    '2 · Baixo: leve insegurança por defeito ou perda de desempenho.',
    '3 · Moderado: insegurança por mau funcionamento.',
    '4 · Alto: insegurança elevada; exemplo: parede descascando.',
    '5 · Muito alto: risco muito elevado à comunidade acadêmica.',
  ] }],
  C: [{ title: 'Patrimônio — Tabela 4', rows: [
    '1 · Mínimo: efeito patrimonial quase imperceptível.',
    '2 · Baixo: pequeno dano ou defeito.',
    '3 · Moderado: sistemas danificados geram risco.',
    '4 · Alto: risco patrimonial elevado; exemplo: telhado com vazamentos.',
    '5 · Muito alto: risco muito elevado ao patrimônio.',
  ] }],
  D: [{ title: 'Solicitações — Tabela 5', rows: [
    '1 · Nunca apresentado.',
    '2 · Solicitado no SIPAC no ano anterior, não desenvolvido.',
    '3 · Solicitado há dois anos, não desenvolvido.',
    '4 · Solicitado há três anos, não desenvolvido.',
    '5 · Elaborado; requer atualização ou modificação.',
  ] }],
  F: [
    { title: 'RPN = severidade × ocorrência × detecção', rows: ['As três escalas abaixo compõem o RPN, que é minimizado no estudo.'] },
    { title: 'Severidade — Tabela 6', rows: [
      '1 · Efeito quase imperceptível.', '2 · Leve deterioração.', '3 · Mau funcionamento.',
      '4 · Inoperância sem comprometer segurança ou infringir normas.', '5 · Segurança comprometida ou infração.',
    ] },
    { title: 'Ocorrência — Tabela 7', rows: ['1 · < 1%.', '2 · 1–10%.', '3 · 10–33%.', '4 · 33–67%.', '5 · 67% (2/3), ocorrência considerada certa pelo artigo.'] },
    { title: 'Detecção — Tabela 8', rows: ['1 · Quase certa.', '2 · Alta.', '3 · Moderada.', '4 · Baixa.', '5 · Difícil; equipe incapaz de identificar o evento.'] },
  ],
}
