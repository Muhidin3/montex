"use client";

import { useSyncExternalStore } from "react";

export type ReviewVerdict = "approved" | "changesRequested";

export interface SectionReview {
  verdict: ReviewVerdict | null;
  note: string;
}

export type ReviewState = Record<string, SectionReview>;

const STORAGE_KEY = "erp.uiKitReview.v1";
const CHANGE_EVENT = "erp-ui-kit-review-change";
const EMPTY_STATE: ReviewState = {};

function isVerdict(value: unknown): value is ReviewVerdict | null {
  return value === null || value === "approved" || value === "changesRequested";
}

function isSectionReview(value: unknown): value is SectionReview {
  return (
    typeof value === "object" &&
    value !== null &&
    "verdict" in value &&
    isVerdict(value.verdict) &&
    "note" in value &&
    typeof value.note === "string"
  );
}

function parseState(raw: string | null): ReviewState {
  if (raw === null) {
    return EMPTY_STATE;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return EMPTY_STATE;
  }
  if (typeof parsed !== "object" || parsed === null) {
    return EMPTY_STATE;
  }
  const state: ReviewState = {};
  for (const [sectionId, review] of Object.entries(parsed)) {
    if (isSectionReview(review)) {
      state[sectionId] = { verdict: review.verdict, note: review.note };
    }
  }
  return state;
}

let cachedRaw: string | null = null;
let cachedState: ReviewState = EMPTY_STATE;

function readState(): ReviewState {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedState = parseState(raw);
  }
  return cachedState;
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function writeState(state: ReviewState): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function useReviewState(): ReviewState {
  return useSyncExternalStore(subscribe, readState, () => EMPTY_STATE);
}

export function updateSectionReview(sectionId: string, change: Partial<SectionReview>): void {
  const current = readState();
  const previous = current[sectionId] ?? { verdict: null, note: "" };
  writeState({ ...current, [sectionId]: { ...previous, ...change } });
}

export function clearReview(): void {
  window.localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}
