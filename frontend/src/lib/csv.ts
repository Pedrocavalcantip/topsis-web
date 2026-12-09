import type { TopsisResult } from "./api.ts";
import type { Alternative, Criterion } from "./decision.ts";

function csv(rows: (string | number | null)[][]): string {
  const field = (value: string | number | null) => {
    const text = typeof value === "number" ? String(value).replace(".", ",") : value ?? "";
    return /[;"\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  return "\uFEFF" + rows.map((row) => row.map(field).join(";")).join("\r\n") + "\r\n";
}

export function csvTemplate(criteria: Criterion[], alternatives: Alternative[]): string {
  return csv([
    ["Alternativa", ...criteria.map((c, i) =>
      `${c.name.trim() || `Critério ${i + 1}`}${c.unit.trim() ? ` [${c.unit.trim()}]` : ""} (${c.direction === "maximize" ? "max" : "min"})`
    )],
    ...alternatives.map((alt, i) => [alt.name.trim() || `A${i + 1}`, ...criteria.map(() => "")]),
  ]);
}

const literal = (text: string) => /^[\s]*[=+@-]|^[\t\r\n]/.test(text) ? "'" + text : text;

export function resultsCsv(result: TopsisResult, criteria: Criterion[], sections: ReadonlySet<string>): string {
  const { decision } = result;
  const index = new Map(decision.alternatives.map((name, i) => [name, i]));
  const rows: (string | number | null)[][] = [
    ["Posição", "Alternativa", "C*", "D+", "D-", "Empate"],
    ...result.ranking.map(({ alternative, rank, score, tied }) => {
      const i = index.get(alternative)!;
      return [rank, literal(alternative), score, result.distances_positive[i], result.distances_negative[i], tied ? "Sim" : "Não"];
    }),
  ];
  if (sections.has("pesos")) {
    rows.push([], ["Critérios"], ["Critério", "Unidade", "Direção", "Peso"]);
    criteria.forEach((criterion, i) => rows.push([
      literal(criterion.name), literal(criterion.unit), decision.directions[i] === "maximize" ? "Maximizar" : "Minimizar", decision.weights[i],
    ]));
  }
  if (sections.has("matrizes")) {
    const matrices = [
      ["Matriz original", decision.matrix],
      ["Matriz normalizada", result.normalized_matrix],
      ["Matriz ponderada", result.weighted_matrix],
    ] as const;
    matrices.forEach(([title, matrix]) => {
      rows.push([], [title], ["Alternativa", ...criteria.map((criterion) => literal(criterion.name))]);
      matrix.forEach((row, i) => rows.push([literal(decision.alternatives[i]), ...row]));
    });
  }
  return csv(rows);
}

export function downloadFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
