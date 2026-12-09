import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { TopsisInput, Preference } from "./api.ts";

// These versioned fixtures have a simple unquoted CSV format. This is a server-only
// data reader, not a user-facing CSV importer and not a source of calculated scores.
async function readFixture(relative: string) {
  const text = await readFile(join(process.cwd(), "..", "backend", "data", relative), "utf8");
  const [header, ...lines] = text.trim().split(/\r?\n/).map((line) => line.split(","));
  return lines.map((values) => Object.fromEntries(header.map((name, index) => [name, values[index]])));
}

export async function getScientificData() {
  const [criteria, rows, ranking] = await Promise.all([
    readFixture("original/ufpe_criteria.csv"),
    readFixture("original/ufpe_matrix.csv"),
    readFixture("expected/ufpe_ranking.csv"),
  ]);
  const original: TopsisInput = {
    alternatives: rows.map((row) => row.project),
    criteria: criteria.map((criterion) => criterion.id),
    matrix: rows.map((row) => criteria.map((criterion) => Number(row[criterion.id]))),
    directions: criteria.map((criterion) => criterion.direction as Preference),
    weights: criteria.map((criterion) => Number(criterion.weight)),
  };
  return {
    original,
    criteria: criteria.map((criterion) => ({
      id: criterion.id, name: criterion.name, unit: criterion.unit,
      direction: criterion.direction as Preference, weight: Number(criterion.weight),
    })),
    published: ranking.map((row) => ({ rank: Number(row.rank), project: row.project, score: Number(row.score) })),
  };
}

export type ScientificData = Awaited<ReturnType<typeof getScientificData>>;

// Shared teaching fixture: the API loads this same CSV. Scores always come from TOPSIS.
export async function getDidacticData() {
  const [rows, metadata] = await Promise.all([
    readFixture("original/ufpe_p1_p6_p8.csv"),
    readFixture("original/ufpe_criteria.csv"),
  ]);
  const ids = Object.keys(rows[0]).filter((id) => id !== "project");
  const criteria = ids.map((id) => {
    const criterion = metadata.find((item) => item.id === id)!;
    return { id, name: criterion.name, unit: criterion.unit, direction: criterion.direction as Preference };
  });
  const decision: TopsisInput = {
    alternatives: rows.map((row) => row.project),
    criteria: ids,
    matrix: rows.map((row) => ids.map((id) => Number(row[id]))),
    directions: criteria.map((criterion) => criterion.direction),
    weights: ids.map(() => 1 / ids.length),
  };
  return { decision, criteria };
}
