"use client";

import { useSyncExternalStore } from "react";
import { isRecord, isTopsisResult, sameDecision, type TopsisResult } from "./api.ts";
import { emptyDraft, isDraft, retainedConfirmations, validateDraft, toTopsisInput, type DecisionDraft, type Step } from "./decision.ts";

const STORAGE_KEY = "topsis-web.decision.v1";
interface DecisionSession {
  confirmed: Step[];
  ready: boolean;
  draft: DecisionDraft;
  step: Step;
  result: TopsisResult | null;
  storageMessage: string | null;
}
const serverSnapshot: DecisionSession = {
  confirmed: [], ready: false, draft: emptyDraft(), step: 1, result: null, storageMessage: null,
};
let snapshot: DecisionSession | null = null;
const listeners = new Set<() => void>();

function getSnapshot(): DecisionSession {
  if (snapshot) return snapshot;
  snapshot = { ...serverSnapshot, ready: true, draft: emptyDraft() };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return snapshot;
    const saved: unknown = JSON.parse(raw);
    if (!isRecord(saved) || saved.version !== 1 || !isDraft(saved.draft) ||
      typeof saved.step !== "number" || ![1, 2, 3].includes(saved.step)) throw new Error("Invalid saved decision");
    const confirmed: Step[] = [];
    // Old sessions contain no evidence of explicit confirmation: review from step one.
    for (const step of [1, 2, 3] as Step[]) {
      if (Array.isArray(saved.confirmed) && saved.confirmed.includes(step) &&
        !Object.keys(validateDraft(saved.draft, step)).length && (step === 1 || confirmed.includes((step - 1) as Step))) confirmed.push(step);
    }
    const firstPending = ([1, 2, 3] as Step[]).find((step) => !confirmed.includes(step)) ?? 3;
    snapshot = { ...snapshot, draft: saved.draft, confirmed, step: Math.min(saved.step, firstPending) as Step, result: null };
    if (saved.result !== null) {
      try {
        if (!isTopsisResult(saved.result) || !sameDecision(toTopsisInput(saved.draft), saved.result.decision)) {
          throw new Error("Invalid saved result");
        }
        snapshot = { ...snapshot, result: saved.result };
      } catch {
        snapshot = {
          ...snapshot,
          storageMessage: "Os dados da decisão foram recuperados, mas o último resultado local é inválido. Calcule novamente.",
        };
      }
    }
  } catch {
    snapshot = {
      ...snapshot,
      storageMessage: "Não foi possível recuperar a decisão local. Você pode continuar com uma nova decisão; os cálculos continuam disponíveis.",
    };
  }
  return snapshot;
}

function updateSession(update: (previous: DecisionSession) => DecisionSession) {
  snapshot = update(getSnapshot());
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      version: 1, draft: snapshot.draft, step: snapshot.step, result: snapshot.result, confirmed: snapshot.confirmed,
    }));
  } catch {
    snapshot = {
      ...snapshot,
      storageMessage: "O armazenamento local está indisponível. Sua decisão funciona nesta sessão, mas pode ser perdida ao atualizar a página.",
    };
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function useDecision() {
  return useSyncExternalStore(subscribe, getSnapshot, () => serverSnapshot);
}
export function updateDraft(update: (draft: DecisionDraft) => DecisionDraft) {
  updateSession((session) => {
    const draft = update(session.draft);
    const confirmed = retainedConfirmations(session.draft, draft, session.confirmed);
    const firstPending = ([1, 2, 3] as Step[]).find((step) => !confirmed.includes(step)) ?? 3;
    return { ...session, draft, confirmed, step: Math.min(session.step, firstPending) as Step, result: null };
  });
}
export function replaceDraft(draft: DecisionDraft) {
  updateSession((session) => ({ ...session, draft, confirmed: [], step: 1, result: null }));
}
export function setDecisionStep(step: Step) {
  updateSession((session) => {
    const firstPending = ([1, 2, 3] as Step[]).find((item) => !session.confirmed.includes(item)) ?? 3;
    return { ...session, step: Math.min(step, firstPending) as Step };
  });
}
export function saveResult(result: TopsisResult) {
  updateSession((session) => {
    if (!sameDecision(toTopsisInput(session.draft), result.decision)) {
      throw new Error("Os dados foram alterados durante a solicitação. Calcule a decisão novamente.");
    }
    return { ...session, result };
  });
}

export function confirmDecisionStep(step: Step): boolean {
  const session = getSnapshot();
  if (Object.keys(validateDraft(session.draft, step)).length ||
    (step > 1 && !session.confirmed.includes((step - 1) as Step))) return false;
  updateSession((previous) => ({ ...previous, confirmed: [...new Set([...previous.confirmed, step])] }));
  return true;
}
