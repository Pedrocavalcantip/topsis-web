import type { RankingEntry, TopsisResult } from "./api.ts";

export function displayWarnings(result: Pick<TopsisResult, "decision" | "warnings">): string[] {
  const codes = new Map(result.decision.criteria.map((id, j) => [id, `C${j + 1}`]));
  return result.warnings.map((warning) => warning.replace(/\(([^()]*)\)/g, (group, content: string) => {
    const identifiers = content.split(", ");
    return identifiers.some((id) => codes.has(id))
      ? `(${identifiers.map((id) => codes.get(id) ?? id).join(", ")})` : group;
  }));
}

export function capacityCut(ranking: RankingEntry[], capacity: number | null | undefined): {
  start: number;
  end: number;
} | null {
  if (capacity == null || capacity < 1 || capacity >= ranking.length || ranking[0]?.score == null) return null;
  const rankBefore = ranking[capacity - 1].rank;
  if (rankBefore !== ranking[capacity].rank) return { start: capacity, end: capacity };
  const start = ranking.findIndex(({ rank }) => rank === rankBefore);
  const end = ranking.findIndex(({ rank }) => rank > rankBefore);
  return { start, end: end === -1 ? ranking.length : end };
}

export function columnRanges(matrix: number[][]): { min: number; max: number }[] {
  const ranges = matrix[0].map((value) => ({ min: value, max: value }));
  for (const row of matrix) {
    row.forEach((value, j) => {
      ranges[j].min = Math.min(ranges[j].min, value);
      ranges[j].max = Math.max(ranges[j].max, value);
    });
  }
  return ranges;
}

export function radarProfile(result: TopsisResult): number[][] {
  const ranges = columnRanges(result.normalized_matrix);
  return result.normalized_matrix.map((row) => row.map((value, j) => {
    const { min, max } = ranges[j];
    if (min === max) return 0;
    return (result.decision.directions[j] === "maximize" ? value - min : max - value) / (max - min);
  }));
}

export function shares(contributions: number[]): number[] | null {
  const total = contributions.reduce((sum, part) => sum + part, 0);
  return total === 0 ? null : contributions.map((part) => part / total);
}
