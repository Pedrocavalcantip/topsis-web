export type Preference = "maximize" | "minimize";
export type ExampleId = "ufpe" | "p1-p6-p8";

export interface TopsisInput {
  alternatives: string[];
  criteria: string[];
  matrix: number[][];
  directions: Preference[];
  weights: number[];
}

export interface RankingEntry {
  alternative: string;
  rank: number;
  score: number | null;
  tied: boolean;
}

export interface TopsisResult {
  decision: TopsisInput;
  normalized_matrix: number[][];
  weighted_matrix: number[][];
  positive_ideal: number[];
  negative_ideal: number[];
  positive_squared_contributions: number[][];
  negative_squared_contributions: number[][];
  positive_relative_contributions: (number[] | null)[];
  negative_relative_contributions: (number[] | null)[];
  distances_positive: number[];
  distances_negative: number[];
  scores: (number | null)[];
  ranking: RankingEntry[];
  status: "ok" | "indistinguishable";
  zero_columns: string[];
  constant_criteria: string[];
  tie_tolerance: number;
  warnings: string[];
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const numbers = (value: unknown): value is number[] => Array.isArray(value) && value.every(finite);
export const strings = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

export function isTopsisInput(value: unknown): value is TopsisInput {
  if (!isRecord(value) || !strings(value.alternatives) || !strings(value.criteria)) return false;
  const rows = value.alternatives.length;
  const columns = value.criteria.length;
  return rows > 0 && columns > 0 &&
    Array.isArray(value.matrix) && value.matrix.length === rows &&
    value.matrix.every((row) => numbers(row) && row.length === columns) &&
    Array.isArray(value.directions) && value.directions.length === columns &&
    value.directions.every((direction) => direction === "maximize" || direction === "minimize") &&
    numbers(value.weights) && value.weights.length === columns;
}

export function isTopsisResult(value: unknown): value is TopsisResult {
  if (!isRecord(value) || !isTopsisInput(value.decision)) return false;
  const { alternatives, criteria } = value.decision;
  const matrices = ["normalized_matrix", "weighted_matrix", "positive_squared_contributions", "negative_squared_contributions"];
  const vectors = ["positive_ideal", "negative_ideal"];
  return matrices.every((key) => {
    const matrix = value[key];
    return Array.isArray(matrix) && matrix.length === alternatives.length &&
      matrix.every((row) => numbers(row) && row.length === criteria.length);
  }) && ["positive_relative_contributions", "negative_relative_contributions"].every((key) => {
    const rows = value[key];
    return Array.isArray(rows) && rows.length === alternatives.length &&
      rows.every((row) => row === null || (numbers(row) && row.length === criteria.length &&
        row.every((part) => part >= 0 && part <= 1)));
  }) && vectors.every((key) => numbers(value[key]) && value[key].length === criteria.length) &&
    numbers(value.distances_positive) && value.distances_positive.length === alternatives.length &&
    numbers(value.distances_negative) && value.distances_negative.length === alternatives.length &&
    Array.isArray(value.scores) && value.scores.length === alternatives.length &&
    value.scores.every((score) => score === null || (finite(score) && score >= 0 && score <= 1)) &&
    Array.isArray(value.ranking) && value.ranking.length === alternatives.length &&
    value.ranking.every((entry) => isRecord(entry) && typeof entry.alternative === "string" &&
      alternatives.includes(entry.alternative) && Number.isInteger(entry.rank) && Number(entry.rank) >= 1 &&
      (entry.score === null || (finite(entry.score) && entry.score >= 0 && entry.score <= 1)) &&
      typeof entry.tied === "boolean") &&
    (value.status === "ok" || value.status === "indistinguishable") &&
    strings(value.zero_columns) && strings(value.constant_criteria) &&
    finite(value.tie_tolerance) && strings(value.warnings);
}

export function sameDecision(first: TopsisInput, second: TopsisInput): boolean {
  return (["alternatives", "criteria", "matrix", "directions", "weights"] as const)
    .every((key) => JSON.stringify(first[key]) === JSON.stringify(second[key]));
}

export class ApiError extends Error {
  readonly status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function apiErrorMessage(body: unknown, status: number): string {
  if (isRecord(body) && typeof body.detail === "string") return body.detail;
  if (isRecord(body) && Array.isArray(body.detail)) {
    const messages = body.detail.filter(isRecord).map((error) => {
      const location = Array.isArray(error.loc) ? error.loc.filter((part) => part !== "body").join(" → ") : "";
      return `${location ? `${location}: ` : ""}${String(error.msg ?? "Entrada inválida.")}`;
    });
    if (messages.length) return messages.join(body.detail.some((item) => isRecord(item) && item.type === "invalid_csv") ? "\n" : "; ");
  }
  return status >= 500
    ? "O serviço de cálculo está indisponível. Verifique se o backend está em execução e tente novamente."
    : "Não foi possível processar a solicitação. Revise os dados e tente novamente.";
}

async function fetchApi(path: string, options: RequestInit = {}): Promise<Response> {
  const timeout = AbortSignal.timeout(15000);
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      ...options,
      cache: "no-store",
      signal: options.signal ? AbortSignal.any([options.signal, timeout]) : timeout,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError("Não foi possível conectar ao serviço de cálculo. Verifique a conexão e tente novamente.");
  }
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    throw new ApiError(apiErrorMessage(body, response.status), response.status);
  }
  return response;
}

async function request(path: string, options?: RequestInit): Promise<unknown> {
  return (await fetchApi(path, options)).json().catch(() => null);
}

function post(body: unknown, signal?: AbortSignal): RequestInit {
  return { method: "POST", signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
}

export async function getExample(id: ExampleId): Promise<TopsisInput> {
  const body = await request(`/exemplos/${id}`);
  if (!isTopsisInput(body)) throw new ApiError("O serviço retornou um exemplo em formato inesperado.");
  return body;
}

export async function calculateDecision(input: TopsisInput, signal?: AbortSignal): Promise<TopsisResult> {
  const body = await request("/topsis", post(input, signal));
  if (!isTopsisResult(body) || !sameDecision(input, body.decision)) {
    throw new ApiError("O serviço retornou um resultado incompatível com a decisão enviada. Tente calcular novamente.");
  }
  return body;
}

export interface CsvMatrix {
  criteria: { name: string; unit: string | null; direction: Preference | null }[];
  alternatives: string[];
  matrix: number[][];
}

export async function validateCsv(text: string): Promise<CsvMatrix> {
  const body = await request("/csv/validar", post({ text }));
  if (!isRecord(body) || !Array.isArray(body.criteria) || !body.criteria.length ||
    !body.criteria.every((c) => isRecord(c) && typeof c.name === "string" &&
      (c.unit === null || typeof c.unit === "string") &&
      (c.direction === null || c.direction === "maximize" || c.direction === "minimize")) ||
    !strings(body.alternatives) || !body.alternatives.length ||
    !Array.isArray(body.matrix) || body.matrix.length !== body.alternatives.length ||
    !body.matrix.every((row) => numbers(row) && row.length === (body.criteria as unknown[]).length)) {
    throw new ApiError("O serviço retornou uma matriz em formato inesperado.");
  }
  return body as unknown as CsvMatrix;
}

export async function getRocWeights(order: string[], signal: AbortSignal): Promise<number[]> {
  const body = await request("/pesos/ordenacao", post({ order }, signal));
  if (!isRecord(body) || JSON.stringify(body.order) !== JSON.stringify(order) ||
    !numbers(body.weights) || body.weights.length !== order.length ||
    body.weights.some((weight) => weight < 0) ||
    Math.abs(body.weights.reduce((sum, weight) => sum + weight, 0) - 1) > 1e-9) {
    throw new ApiError("O serviço retornou pesos ROC incompatíveis com a ordenação.");
  }
  return body.weights;
}

export interface SimulationParameters { count: number; seed: number; variation: number }
export interface SimulationResult extends SimulationParameters {
  weights: number[][];
  indistinguishable: number;
  frequencies: { alternative: string; positions: Record<string, number> }[];
}

export async function simulateDecision(decision: TopsisInput, params: SimulationParameters): Promise<SimulationResult> {
  const body = await request("/sensibilidade", post({ decision, ...params }));
  if (!isRecord(body) || body.count !== params.count || body.seed !== params.seed ||
    body.variation !== params.variation || !finite(body.indistinguishable) ||
    !Number.isInteger(body.indistinguishable) || body.indistinguishable < 0 || body.indistinguishable > params.count ||
    !Array.isArray(body.weights) || body.weights.length !== params.count ||
    !body.weights.every((row) => numbers(row) && row.length === decision.criteria.length) ||
    !Array.isArray(body.frequencies) || body.frequencies.length !== decision.alternatives.length ||
    !body.frequencies.every((row, i) => isRecord(row) && row.alternative === decision.alternatives[i] &&
      isRecord(row.positions) && Object.entries(row.positions).every(([rank, count]) =>
        /^[1-9]\d*$/.test(rank) && Number(rank) <= decision.alternatives.length &&
        finite(count) && Number.isInteger(count) && count > 0 && count <= params.count))) {
    throw new ApiError("O serviço retornou uma simulação em formato inesperado.");
  }
  return body as unknown as SimulationResult;
}

export async function requestPdf(body: {
  decision: TopsisInput;
  names: string[];
  units: string[];
  weight_method: string;
  intermediate: boolean;
  chart: boolean;
}, signal?: AbortSignal): Promise<Blob> {
  const response = await fetchApi("/exportar/pdf", post(body, signal));
  if (!response.headers.get("content-type")?.startsWith("application/pdf")) {
    throw new ApiError("O serviço retornou um relatório em formato inesperado.");
  }
  return response.blob();
}
