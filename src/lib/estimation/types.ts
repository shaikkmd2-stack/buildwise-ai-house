/**
 * Domain types for BUILDWISE AI estimation.
 * Pure data contracts — no UI, no React.
 */

export type UnitSystem = "metric" | "imperial";

export interface FoundationInputs {
  /** Plan length of the foundation footprint. */
  lengthM: number | null;
  /** Plan width of the foundation footprint. */
  widthM: number | null;
  /** Depth of excavation / footing. */
  depthM: number | null;
  /** Slab or raft thickness. */
  slabThicknessM: number | null;
  /** Number of isolated footings, if applicable. */
  footingCount: number | null;
  /** Reinforcement ratio expressed as kg of steel per cubic metre of concrete. */
  steelRatioKgPerM3: number | null;
  /** Unit rate for concrete, in the user's own currency. */
  concreteRatePerM3: number | null;
  /** Unit rate for steel, in the user's own currency. */
  steelRatePerKg: number | null;
  /** Unit rate for excavation, in the user's own currency. */
  excavationRatePerM3: number | null;
}

export const emptyFoundationInputs: FoundationInputs = {
  lengthM: null,
  widthM: null,
  depthM: null,
  slabThicknessM: null,
  footingCount: null,
  steelRatioKgPerM3: null,
  concreteRatePerM3: null,
  steelRatePerKg: null,
  excavationRatePerM3: null,
};

export type EstimateStatus = "staged" | "ready" | "error";

export interface EstimateResult {
  status: EstimateStatus;
  /** Human-readable explanation shown by the UI. */
  message: string;
  /** Populated only when status === "ready". */
  quantities?: Record<string, number>;
  totals?: Record<string, number>;
}
