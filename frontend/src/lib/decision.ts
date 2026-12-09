import { type CsvMatrix, type Preference, type TopsisInput, isRecord } from "./api.ts";

export interface Criterion {
  id: string;
  name: string;
  unit: string;
  direction: Preference;
  weight: string;
}
export interface Alternative { id: string; name: string; values: string[] }
export interface DecisionDraft {
  criteria: Criterion[];
  alternatives: Alternative[];
  weightMode: "equal" | "manual" | "roc";
  roc?: { order: string[]; weights?: number[] };
  capacity?: number | null;
}
export interface CriterionInfo { id: string; name: string; unit: string }
export type Step = 1 | 2 | 3;
export type FieldErrors = Record<string, string>;

export function emptyDraft(): DecisionDraft {
  return {
    criteria: ["C1", "C2"].map((id) => ({ id, name: "", unit: "", direction: "maximize", weight: "0.5" })),
    alternatives: ["A1", "A2"].map((id) => ({ id, name: "", values: ["", ""] })),
    weightMode: "equal",
  };
}

export function isDraft(value: unknown): value is DecisionDraft {
  if (!isRecord(value) || !Array.isArray(value.criteria) || !value.criteria.length ||
    !Array.isArray(value.alternatives) || !value.alternatives.length) return false;
  const columns = value.criteria.length;
  return (value.weightMode === "equal" || value.weightMode === "manual" || value.weightMode === "roc") &&
    (value.capacity == null || (typeof value.capacity === "number" && Number.isSafeInteger(value.capacity) && value.capacity >= 1 && value.capacity <= value.alternatives.length)) &&
    (value.roc === undefined ? value.weightMode !== "roc" :
      isRecord(value.roc) && Array.isArray(value.roc.order) && value.roc.order.length === columns &&
      new Set(value.roc.order).size === columns &&
      value.roc.order.every((id) => typeof id === "string" &&
        (value.criteria as unknown[]).some((criterion) => isRecord(criterion) && criterion.id === id)) &&
      (value.roc.weights === undefined || (Array.isArray(value.roc.weights) &&
        value.roc.weights.length === columns &&
        value.roc.weights.every((weight) => typeof weight === "number" && Number.isFinite(weight) && weight >= 0)))) &&
    value.criteria.every((criterion) => isRecord(criterion) && typeof criterion.id === "string" &&
      typeof criterion.name === "string" && typeof criterion.unit === "string" &&
      typeof criterion.weight === "string" && ["maximize", "minimize"].includes(String(criterion.direction))) &&
    new Set(value.criteria.map((criterion) => criterion.id)).size === columns &&
    value.alternatives.every((alternative) => isRecord(alternative) && typeof alternative.id === "string" &&
      typeof alternative.name === "string" && Array.isArray(alternative.values) && alternative.values.length === columns &&
      alternative.values.every((cell) => typeof cell === "string")) &&
    new Set(value.alternatives.map((alternative) => alternative.id)).size === value.alternatives.length;
}

export function draftFromExample(input: TopsisInput, information: CriterionInfo[]): DecisionDraft {
  return {
    criteria: input.criteria.map((id, index) => ({
      id,
      name: information.find((criterion) => criterion.id === id)?.name ?? id,
      unit: information.find((criterion) => criterion.id === id)?.unit ?? "",
      direction: input.directions[index],
      weight: String(input.weights[index]),
    })),
    alternatives: input.alternatives.map((name, index) => ({
      id: `row-${index}`, name, values: input.matrix[index].map(String),
    })),
    weightMode: input.weights.every((weight) => weight === 1 / input.criteria.length) ? "equal" : "manual",
  };
}

export function parseNumber(value: string): number | null {
  const text = value.trim();
  if (!/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:[eE][+-]?\d+)?$/.test(text)) return null;
  const number = Number(text.replace(",", "."));
  return Number.isFinite(number) ? number : null;
}

export function draftWeights(draft: DecisionDraft): (number | null)[] {
  if (draft.weightMode === "roc") {
    const entries = draft.roc?.order.map((id, index) => [id, draft.roc?.weights?.[index]] as const);
    const weights = new Map(entries);
    return draft.criteria.map(({ id }) => weights.get(id) ?? null);
  }
  return draft.criteria.map((criterion) => draft.weightMode === "equal"
    ? 1 / draft.criteria.length : parseNumber(criterion.weight));
}

export function validateDraft(draft: DecisionDraft, throughStep: Step): FieldErrors {
  const errors: FieldErrors = {};
  const names = draft.criteria.map((criterion) => criterion.name.trim());
  draft.criteria.forEach((criterion, index) => {
    if (!names[index]) errors[`criterion-name-${index}`] = "Informe o nome do critério.";
    else if (names.indexOf(names[index]) !== index) errors[`criterion-name-${index}`] = "Use nomes de critérios diferentes.";
    if (!["maximize", "minimize"].includes(criterion.direction)) errors[`criterion-direction-${index}`] = "Selecione uma direção válida.";
  });
  if (throughStep >= 2) {
    const alternativeNames = draft.alternatives.map((alternative) => alternative.name.trim());
    draft.alternatives.forEach((alternative, row) => {
      if (!alternativeNames[row]) errors[`alternative-name-${row}`] = "Informe o nome da alternativa.";
      else if (alternativeNames.indexOf(alternativeNames[row]) !== row) errors[`alternative-name-${row}`] = "Use nomes de alternativas diferentes.";
      alternative.values.forEach((value, column) => {
        if (parseNumber(value) === null) errors[`cell-${row}-${column}`] = "Informe um número finito. Use vírgula ou ponto decimal, sem separador de milhar.";
      });
    });
  }
  if (throughStep >= 3) {
    if (draft.weightMode === "roc" && !draft.roc?.weights) {
      errors["weight-sum"] = "Aguarde o cálculo dos pesos ROC.";
      return errors;
    }
    const weights = draftWeights(draft);
    weights.forEach((weight, index) => {
      if (weight === null || weight < 0) errors[`weight-${index}`] = "Informe um peso não negativo e finito.";
    });
    if (weights.every((weight): weight is number => weight !== null && weight >= 0)) {
      const sum = weights.reduce((total, weight) => total + weight, 0);
      if (Math.abs(sum - 1) > 1e-9) errors["weight-sum"] = "A soma dos pesos deve ser 100%. Os valores não são ajustados automaticamente.";
    }
  }
  return errors;
}

export function toTopsisInput(draft: DecisionDraft): TopsisInput {
  if (Object.keys(validateDraft(draft, 3)).length) throw new Error("A decisão contém campos inválidos.");
  return {
    alternatives: draft.alternatives.map((alternative) => alternative.name.trim()),
    criteria: draft.criteria.map((criterion) => criterion.id),
    matrix: draft.alternatives.map((alternative) => alternative.values.map((value) => parseNumber(value)!)),
    directions: draft.criteria.map((criterion) => criterion.direction),
    weights: draftWeights(draft) as number[],
  };
}

export const formatNumber = (value: number, digits = 6) =>
  value !== 0 && (Math.abs(value) < 10 ** -digits || Math.abs(value) >= 1e10)
    ? value.toExponential(digits).replace(".", ",")
    : value.toLocaleString("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
export const formatValue = (value: number) =>
  value.toLocaleString("pt-BR", { maximumFractionDigits: 12 });


export function draftFromCsv(data: CsvMatrix, previous: DecisionDraft): DecisionDraft {
  const criteria = data.criteria.map(({ name, unit, direction }, index) => {
    const existing = previous.criteria.find((criterion) => criterion.name.trim() === name);
    return {
      id: `csv-criterion-${index}`, name,
      unit: unit ?? existing?.unit ?? "",
      direction: direction ?? existing?.direction ?? "maximize",
      weight: String(1 / data.criteria.length),
    } satisfies Criterion;
  });
  return {
    criteria,
    alternatives: data.alternatives.map((name, index) => ({
      id: `csv-row-${index}`, name, values: data.matrix[index].map(String),
    })),
    weightMode: "equal",
    capacity: previous.capacity == null ? null : Math.min(previous.capacity, data.alternatives.length),
  };
}

export const WEIGHT_METHODS = { equal: "Iguais", manual: "Manuais", roc: "Ordenação ROC" } as const;

// Shift the decimal exponent without rounding the stored fraction for presentation.
export function weightPercentage(weight: string): string {
  if (parseNumber(weight) === null) return weight;
  const [mantissa, exponent = "0"] = weight.trim().replace(",", ".").toLowerCase().split("e");
  return String(Number(`${mantissa}e${Number(exponent) + 2}`)).replace(".", ",");
}
export function percentageWeight(percentage: string): string {
  if (parseNumber(percentage) === null) return percentage;
  const [mantissa, exponent = "0"] = percentage.trim().replace(",", ".").toLowerCase().split("e");
  return `${mantissa}e${Number(exponent) - 2}`;
}

export function hasDecisionData(draft: DecisionDraft): boolean {
  return draft.criteria.some((c) => c.name.trim() || c.unit.trim() || c.direction !== "maximize" || c.weight !== "0.5") ||
    draft.alternatives.some((a) => a.name.trim() || a.values.some((v) => v.trim())) ||
    draft.criteria.length !== 2 || draft.alternatives.length !== 2 || draft.weightMode !== "equal" || draft.capacity != null;
}

export function retainedConfirmations(previous: DecisionDraft, next: DecisionDraft, confirmed: Step[]): Step[] {
  const criteriaData = (draft: DecisionDraft) => draft.criteria.map(({ id, name, unit, direction }) => ({ id, name, unit, direction }));
  if (JSON.stringify(criteriaData(previous)) !== JSON.stringify(criteriaData(next))) return [];
  if (JSON.stringify(previous.alternatives) !== JSON.stringify(next.alternatives)) return confirmed.filter((step) => step < 2);
  if (JSON.stringify(previous) !== JSON.stringify(next)) return confirmed.filter((step) => step < 3);
  return confirmed;
}
