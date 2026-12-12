import { emptyFoundationInputs, type EstimateResult, type FoundationInputs } from "./types";

/**
 * Calculation engine for the foundation stage.
 *
 * This module is intentionally decoupled from the UI: it receives plain input
 * values and returns a plain result object. The estimation formulas themselves
 * are not yet approved for release, so the engine reports a "staged" status and
 * never invents numbers.
 */

export const STAGED_MESSAGE =
  "The foundation calculation engine is staged and not active yet. Your entered values are saved on this screen, but no quantities or costs are produced until the verified formula set is released.";

export function createEmptyInputs(): FoundationInputs {
  return { ...emptyFoundationInputs };
}

export function countProvidedInputs(inputs: FoundationInputs): number {
  return Object.values(inputs).filter(
    (value) => typeof value === "number" && Number.isFinite(value),
  ).length;
}

export function totalInputCount(): number {
  return Object.keys(emptyFoundationInputs).length;
}

/** Parses a raw text field into a number, keeping empty fields truly empty. */
export function parseNumericField(raw: string | number | undefined | null): number | null {
  if (raw === undefined || raw === null) return null;
  const trimmed = String(raw).trim();
  if (trimmed === "") return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

export function estimateFoundation(_inputs: FoundationInputs): EstimateResult {
  return { status: "staged", message: STAGED_MESSAGE };
}

export const ESTIMATE_DISCLAIMER =
  "BUILDWISE AI produces preliminary estimates for early planning only. Outputs are not a tender, quotation, or structural design, and must be verified by a qualified engineer or quantity surveyor before construction decisions are made.";
