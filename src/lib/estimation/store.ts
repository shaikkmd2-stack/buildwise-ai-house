import { useSyncExternalStore } from "react";
import type { CalculationResult } from "./calculator";

/**
 * In-memory handoff between the planner and the results page.
 * Nothing is persisted and nothing is pre-seeded: a fresh session starts empty.
 */

let current: CalculationResult | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

export function setCalculationResult(result: CalculationResult | null) {
  current = result;
  emit();
}

export function getCalculationResult(): CalculationResult | null {
  return current;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useCalculationResult(): CalculationResult | null {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );
}
