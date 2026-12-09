import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { isTopsisInput, sameDecision, type TopsisResult, type TopsisInput } from "../src/lib/api.ts";
import { draftFromCsv, draftFromExample, draftWeights, emptyDraft, isDraft, parseNumber, percentageWeight, weightPercentage, retainedConfirmations, hasDecisionData, formatNumber, toTopsisInput, validateDraft } from "../src/lib/decision.ts";

import { csvTemplate, resultsCsv } from "../src/lib/csv.ts";
import { capacityCut, displayWarnings, radarProfile, shares } from "../src/lib/result-views.ts";

const input: TopsisInput = {
  alternatives: ["A", "B"], criteria: ["cost", "benefit"], matrix: [[1, 2], [3, 4]],
  directions: ["minimize", "maximize"], weights: [0.5, 0.5],
};
const information = [
  { id: "cost", name: "Custo", unit: "R$" },
  { id: "benefit", name: "Benefício", unit: "pontos" },
];
test("result warnings use public criterion codes without changing numeric explanations", () => {
  assert.deepEqual(displayWarnings({
    decision: { ...input, criteria: ["csv-criterion-0", "opaque-uuid"] },
    warnings: ["Colunas zeradas (csv-criterion-0, opaque-uuid).", "Indefinido (0/0); empate (1, 1, 3)."],
  }), ["Colunas zeradas (C1, C2).", "Indefinido (0/0); empate (1, 1, 3)."]);
});
for (const [text, expected] of [["0", 0], ["-1,5", -1.5], ["0.125", 0.125], ["1e3", 1000], [" 2,75 ", 2.75]] as const) {
  test(`parse finite decimal ${text}`, () => assert.equal(parseNumber(text), expected));
}
for (const text of ["", " ", "NaN", "Infinity", "1e999", "1.000,5", "12abc", "1,2,3"]) {
  test(`reject invalid decimal ${JSON.stringify(text)}`, () => assert.equal(parseNumber(text), null));
}
test("new draft is editable but cannot be sent as a calculation", () => {
  const draft = emptyDraft();
  assert.ok(isDraft(draft));
  assert.ok(Object.keys(validateDraft(draft, 1)).length);
  assert.throws(() => toTopsisInput(draft));
});
test("example round-trip preserves every numeric value, ID and preference", () => {
  assert.deepEqual(toTopsisInput(draftFromExample(input, information)), input);
});
test("step one does not prematurely validate alternative cells", () => {
  const draft = draftFromExample(input, information);
  draft.alternatives[0].values[0] = "";
  assert.deepEqual(validateDraft(draft, 1), {});
  assert.ok(validateDraft(draft, 2)["cell-0-0"]);
});
test("names must be unique after trimming", () => {
  const draft = draftFromExample(input, information);
  draft.criteria[1].name = " Custo ";
  draft.alternatives[1].name = " A ";
  const errors = validateDraft(draft, 2);
  assert.ok(errors["criterion-name-1"]);
  assert.ok(errors["alternative-name-1"]);
});
test("equal weights adapt to a changed criterion count", () => {
  const draft = draftFromExample(input, information);
  draft.criteria.push({ id: "new", name: "Novo", unit: "", direction: "maximize", weight: "" });
  assert.deepEqual(draftWeights(draft), [1 / 3, 1 / 3, 1 / 3]);
});
test("manual weights are transmitted unchanged, including comma decimals", () => {
  const draft = draftFromExample(input, information);
  draft.weightMode = "manual";
  draft.criteria[0].weight = "0,8";
  draft.criteria[1].weight = "0,2";
  assert.deepEqual(toTopsisInput(draft).weights, [0.8, 0.2]);
});
for (const weights of [["0.4", "0.4"], ["0.6", "0.6"], ["-0.1", "1.1"], ["", "1"]]) {
  test(`invalid manual weights ${weights}`, () => {
    const draft = draftFromExample(input, information);
    draft.weightMode = "manual";
    draft.criteria.forEach((criterion, index) => { criterion.weight = weights[index]; });
    assert.ok(Object.keys(validateDraft(draft, 3)).length);
    assert.throws(() => toTopsisInput(draft));
  });
}
test("weight tolerance matches the backend without renormalization", () => {
  const draft = draftFromExample(input, information);
  draft.weightMode = "manual";
  draft.criteria[1].weight = "0.5000000005";
  assert.deepEqual(toTopsisInput(draft).weights, [0.5, 0.5000000005]);
  draft.criteria[1].weight = "0.500000002";
  assert.ok(validateDraft(draft, 3)["weight-sum"]);
});
test("changing any scientific input disables comparison with the original scenario", () => {
  const identical = structuredClone(input);
  assert.ok(sameDecision(input, identical));
  const mutations = [
    (value: TopsisInput) => { value.weights = [0.8, 0.2]; },
    (value: TopsisInput) => { value.matrix[0][0] = 999; },
    (value: TopsisInput) => { value.directions[0] = "maximize"; },
    (value: TopsisInput) => { value.alternatives[0] = "other"; },
    (value: TopsisInput) => { value.criteria[0] = "other"; },
  ];
  for (const mutate of mutations) {
    const modified = structuredClone(input);
    mutate(modified);
    assert.equal(sameDecision(input, modified), false);
  }
});
test("corrupt local drafts and malformed API examples are rejected", () => {
  assert.equal(isDraft(null), false);
  assert.equal(isDraft({ ...emptyDraft(), alternatives: [] }), false);
  const draft = emptyDraft();
  draft.alternatives[0].values = [""];
  assert.equal(isDraft(draft), false);
  assert.equal(isTopsisInput({ ...input, matrix: [[1]] }), false);
  assert.equal(isTopsisInput({ ...input, matrix: [[NaN, 2], [3, 4]] }), false);
});

let storageTestId = 0;
async function storageFixture(context: TestContext, raw: string | null, blocked = false) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  let content = raw;
  const storage = {
    blocked,
    getItem: () => content,
    setItem: (_key: string, value: string) => {
      if (storage.blocked) throw new Error("Storage unavailable");
      content = value;
    },
  };
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: storage });
  context.after(() => {
    if (descriptor) Object.defineProperty(globalThis, "localStorage", descriptor);
    else Reflect.deleteProperty(globalThis, "localStorage");
  });
  // A fresh module instance represents a page refresh; no browser or API is mocked.
  const url = new URL(`../src/lib/decision-store.ts?test=${++storageTestId}`, import.meta.url);
  const store: typeof import("../src/lib/decision-store.ts") = await import(url.href);
  return { store, storage, saved: () => JSON.parse(content!) };
}
test("saved draft is restored with its values and editable metadata", async (context) => {
  const draft = draftFromExample(input, information);
  draft.alternatives[0].values[0] = "1,25";
  const fixture = await storageFixture(context, JSON.stringify({ version: 1, draft, step: 1, result: null }));
  assert.equal(fixture.store.confirmDecisionStep(1), true);
  fixture.store.setDecisionStep(2);
  assert.deepEqual(fixture.saved().draft, draft);
  assert.equal(fixture.saved().step, 2);
});
test("malformed saved JSON recovers without crashing", async (context) => {
  const fixture = await storageFixture(context, "{");
  assert.doesNotThrow(() => fixture.store.setDecisionStep(1));
  assert.ok(isDraft(fixture.saved().draft));
  assert.equal(fixture.saved().result, null);
});
test("corrupt saved results do not discard a valid draft", async (context) => {
  const draft = draftFromExample(input, information);
  const fixture = await storageFixture(context, JSON.stringify({ version: 1, draft, step: 2, result: {} }));
  fixture.store.setDecisionStep(3);
  assert.deepEqual(fixture.saved().draft, draft);
  assert.equal(fixture.saved().result, null);
});
test("storage write failure retains the decision in memory", async (context) => {
  const fixture = await storageFixture(context, null, true);
  const draft = draftFromExample(input, information);
  assert.doesNotThrow(() => fixture.store.replaceDraft(draft));
  fixture.storage.blocked = false;
  fixture.store.setDecisionStep(2);
  assert.deepEqual(fixture.saved().draft, draft);
});

test("ROC maps ordered server weights back to matrix columns and requires a complete reply", () => {
  const draft = draftFromExample(input, information);
  draft.weightMode = "roc";
  draft.roc = { order: ["benefit", "cost"] };
  assert.ok(isDraft(draft));
  assert.throws(() => toTopsisInput(draft));
  draft.roc.weights = [0.75, 0.25];
  assert.deepEqual(toTopsisInput(draft).weights, [0.25, 0.75]);
  assert.equal(isDraft({ ...draft, roc: { order: ["cost", "cost"], weights: [0.75, 0.25] } }), false);
});

test("CSV import preserves configured directions where absent, starts with equal weights and clips capacity", () => {
  const previous = { ...draftFromExample(input, information), capacity: 2 };
  const draft = draftFromCsv({
    alternatives: ["Única"], matrix: [[-1.25, 3.05]],
    criteria: [
      { name: "Custo", unit: null, direction: null },
      { name: "Resultado", unit: "dias", direction: "minimize" },
    ],
  }, previous);
  assert.equal(draft.capacity, 1);
  assert.equal(draft.criteria[0].unit, "R$");
  assert.equal(draft.criteria[1].unit, "dias");
  assert.deepEqual(toTopsisInput(draft).matrix, [[-1.25, 3.05]]);
  assert.deepEqual(toTopsisInput(draft).directions, ["minimize", "minimize"]);
  assert.deepEqual(toTopsisInput(draft).weights, [0.5, 0.5]);
});

test("CSV template escapes names and uses configured units and directions", () => {
  const draft = draftFromExample(input, information);
  draft.criteria[0].name = 'Custo; "final"';
  draft.alternatives[0].name = 'A; "Porto"';
  assert.equal(csvTemplate(draft.criteria, draft.alternatives),
    '\ufeffAlternativa;"Custo; ""final"" [R$] (min)";Benefício [pontos] (max)\r\n"A; ""Porto""";;\r\nB;;\r\n');
});

test("results CSV uses the API order and distances, preserves full decimals and empty undefined scores", () => {
  const decision = { ...input, alternatives: ["A", '=B;"projeto"'] };
  const result = {
    decision, ranking: [
      { alternative: '=B;"projeto"', rank: 1, score: 0.75893234564, tied: false },
      { alternative: "A", rank: 2, score: null, tied: true },
    ],
    positive_relative_contributions: [[0.5, 0.5], [0.5, 0.5]],
    negative_relative_contributions: [null, [0.5, 0.5]],
    distances_positive: [0.25, 0.125], distances_negative: [0, 0.5],
  } as TopsisResult;
  assert.equal(resultsCsv(result, [], new Set()),
    '\ufeffPosição;Alternativa;C*;D+;D-;Empate\r\n1;"\'=B;""projeto""";0,75893234564;0,125;0,5;Não\r\n2;A;;0,25;0;Sim\r\n');
});

test("capacity marks the full tied group, preserves rank gaps and skips an undefined ranking", () => {
  const rows = [1, 2, 2, 4].map((rank, index) =>
    ({ rank, alternative: String(index), score: 1 / rank, tied: rank === 2 }));
  assert.deepEqual(capacityCut(rows, 1), { start: 1, end: 1 });
  assert.deepEqual(capacityCut(rows, 2), { start: 1, end: 3 });
  assert.deepEqual(capacityCut(rows, 3), { start: 3, end: 3 });
  assert.equal(capacityCut(rows, 4), null);
  assert.equal(capacityCut(rows.map((row) => ({ ...row, score: null })), 1), null);
});

test("chart values handle negative inputs, cost direction and zero squared sums", () => {
  const result = {
    decision: { directions: ["maximize", "minimize", "maximize"] },
    normalized_matrix: [[-0.8, -0.8, 0], [-0.4, -0.4, 0], [0, 0, 0]],
  } as TopsisResult;
  assert.deepEqual(radarProfile(result), [[0, 1, 0], [0.5, 0.5, 0], [1, 0, 0]]);
  assert.deepEqual(shares([0.03, 0.01, 0]), [0.75, 0.25, 0]);
  assert.equal(shares([0, 0, 0]), null);
});


test("examples with unequal original weights preserve them", () => {
  const original = { ...input, weights: [0.123456789012345, 0.876543210987655] };
  assert.deepEqual(toTopsisInput(draftFromExample(original, information)), original);
});
test("percentage editing converts comma decimals and retains precision", () => {
  assert.equal(percentageWeight("12,5"), "12.5e-2");
  assert.equal(Number(percentageWeight("12,3456789012345")), 0.123456789012345);
  assert.equal(weightPercentage("0.123456789012345"), "12,3456789012345");
  assert.equal(percentageWeight(""), "");
  assert.equal(percentageWeight("abc"), "abc");
  assert.equal(weightPercentage("0.125"), "12,5");
  assert.equal(Number(percentageWeight("1e-10")), 1e-12);
  const draft = draftFromExample(input, information);
  draft.weightMode = "manual";
  draft.criteria[0].weight = percentageWeight("80");
  draft.criteria[1].weight = percentageWeight("20");
  assert.deepEqual(toTopsisInput(draft).weights, [0.8, 0.2]);
});
test("empty drafts need no replacement confirmation; edits and examples do", () => {
  assert.equal(hasDecisionData(emptyDraft()), false);
  const draft = emptyDraft();
  draft.criteria[0].unit = "R$";
  assert.equal(hasDecisionData(draft), true);
  assert.equal(hasDecisionData(draftFromExample(input, information)), true);
});
test("edits invalidate the affected stage and downstream confirmations", () => {
  const previous = draftFromExample(input, information);
  const next = structuredClone(previous);
  next.criteria[0].weight = "0.4";
  assert.deepEqual(retainedConfirmations(previous, next, [1, 2, 3]), [1, 2]);
  next.alternatives[0].values[0] = "99";
  assert.deepEqual(retainedConfirmations(previous, next, [1, 2, 3]), [1]);
  next.criteria[0].direction = "maximize";
  assert.deepEqual(retainedConfirmations(previous, next, [1, 2, 3]), []);
});
test("old sessions restore data without inventing confirmations or allowing jumps", async (context) => {
  const draft = draftFromExample(input, information);
  const fixture = await storageFixture(context, JSON.stringify({ version: 1, draft, step: 3, result: null }));
  fixture.store.setDecisionStep(3);
  assert.equal(fixture.saved().step, 1);
  assert.deepEqual(fixture.saved().confirmed, []);
  assert.equal(fixture.store.confirmDecisionStep(3), false);
  assert.equal(fixture.store.confirmDecisionStep(2), false);
  assert.equal(fixture.store.confirmDecisionStep(1), true);
  fixture.store.setDecisionStep(3);
  assert.equal(fixture.saved().step, 2);
  assert.equal(fixture.store.confirmDecisionStep(2), true);
  fixture.store.setDecisionStep(3);
  assert.deepEqual(fixture.saved().confirmed, [1, 2]);
  assert.equal(fixture.store.confirmDecisionStep(3), true);
  fixture.store.updateDraft((d) => ({ ...d, weightMode: "manual" }));
  assert.deepEqual(fixture.saved().confirmed, [1, 2]);
  fixture.store.updateDraft((d) => ({ ...d, alternatives: d.alternatives.map((a, i) => i ? a : { ...a, name: "Edited" }) }));
  assert.deepEqual(fixture.saved().confirmed, [1]);
  assert.equal(fixture.saved().step, 2);
  fixture.store.replaceDraft(draft);
  assert.deepEqual(fixture.saved().confirmed, []);
});
test("valid confirmations persist, but invalid saved confirmations are discarded", async (context) => {
  const draft = draftFromExample(input, information);
  const fixture = await storageFixture(context, JSON.stringify({ version: 1, draft, step: 3, confirmed: [1, 2], result: null }));
  fixture.store.setDecisionStep(3);
  assert.equal(fixture.saved().step, 3);
  assert.deepEqual(fixture.saved().confirmed, [1, 2]);
  fixture.store.updateDraft((d) => ({ ...d, criteria: d.criteria.map((c, i) => i ? c : { ...c, name: "" }) }));
  assert.equal(fixture.store.confirmDecisionStep(1), false);
  assert.equal(fixture.saved().step, 1);
  assert.deepEqual(fixture.saved().confirmed, []);
});


test("shared teaching fixture matches the seminar and survives the decision form", async () => {
  const { getDidacticData, getScientificData } = await import("../src/lib/scientific-data.ts");
  const { decision, criteria } = await getDidacticData();
  assert.deepEqual(decision, {
    alternatives: ["P1", "P6", "P8"], criteria: ["A", "B", "H"],
    matrix: [[3, 1, 10000], [5, 3, 90000], [3, 4, 20000]],
    directions: ["maximize", "maximize", "minimize"], weights: [1 / 3, 1 / 3, 1 / 3],
  });
  const draft = draftFromExample(decision, criteria);
  assert.equal(draft.weightMode, "equal");
  assert.deepEqual(toTopsisInput(draft), decision);
  const { original } = await getScientificData();
  assert.equal(original.alternatives.length, 15);
  assert.equal(original.criteria.length, 8);
  assert.deepEqual(decision.matrix, decision.alternatives.map((project) =>
    decision.criteria.map((criterion) => original.matrix[original.alternatives.indexOf(project)][original.criteria.indexOf(criterion)])));
});

test("formatting preserves positive tiny distances in formulas, charts and tooltips", () => {
  for (const digits of [2, 4, 6]) {
    for (const value of [1e-7, 1e-162, 1e-300, Number.MIN_VALUE]) {
      const formatted = formatNumber(value, digits);
      assert.ok(formatted.includes('e-'));
      assert.ok(Number(formatted.replace(',', '.')) > 0);
    }
  }
  const plus = 2 / Math.sqrt(10) * 1e-300;
  const minus = 1 / Math.sqrt(10) * 1e-300;
  assert.equal(`${formatNumber(minus, 4)} / (${formatNumber(plus, 4)} + ${formatNumber(minus, 4)})`,
    '3,1623e-301 / (6,3246e-301 + 3,1623e-301)');
  assert.equal(formatNumber(0, 4), '0,0000');
  assert.equal(formatNumber(.333333333333, 6), '0,333333');
});
