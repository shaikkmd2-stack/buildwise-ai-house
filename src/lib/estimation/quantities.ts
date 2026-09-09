/**
 * BUILDWISE AI — indicative quantity engine.
 *
 * Quantities are derived from centrally configured coefficients applied to the
 * built-up area. They are INDICATIVE ONLY: they are not a bill of quantities
 * and they are not derived from a structural design. Every coefficient and
 * every assumption is visible to the user.
 *
 * Any quantity can be overridden manually. A manual quantity always wins over
 * the estimated one, and the source stays visible.
 */

import { MATERIAL_BY_ID, type MaterialId } from "./materials";

export type QuantitySource = "estimated" | "manual" | "not-set";

export interface QuantityCoefficient {
  materialId: MaterialId;
  /** Quantity of the material per sq.ft of built-up area. */
  perSqft: number | null;
  unit: string;
  /** The assumption behind this coefficient, shown in the UI. */
  assumption: string;
}

export const QUANTITY_COEFFICIENTS: QuantityCoefficient[] = [
  {
    materialId: "cement",
    perSqft: 0.4,
    unit: "bag (50 kg)",
    assumption:
      "0.40 bags of cement per sq.ft of built-up area, covering RCC, masonry and plaster for a typical low-rise residential frame.",
  },
  {
    materialId: "steel",
    perSqft: 4,
    unit: "kg",
    assumption:
      "4.0 kg of TMT steel per sq.ft of built-up area, typical for a G+1 residential RCC frame on normal soil.",
  },
  {
    materialId: "bricks",
    perSqft: 8,
    unit: "nos",
    assumption:
      "8 bricks per sq.ft of built-up area, assuming standard 9-inch external and 4.5-inch internal walls.",
  },
  {
    materialId: "sand",
    perSqft: 1.2,
    unit: "cu.ft",
    assumption:
      "1.20 cu.ft of sand per sq.ft of built-up area, across concrete, masonry mortar and plaster.",
  },
  {
    materialId: "aggregate",
    perSqft: 1.35,
    unit: "cu.ft",
    assumption:
      "1.35 cu.ft of coarse aggregate per sq.ft of built-up area for RCC work.",
  },
  {
    materialId: "labour",
    perSqft: 1,
    unit: "sq.ft",
    assumption:
      "Civil labour is charged against the full built-up area, at one unit per sq.ft.",
  },
  {
    materialId: "flooring",
    perSqft: 1,
    unit: "sq.ft",
    assumption:
      "Flooring area is taken as equal to the built-up area, at one unit per sq.ft.",
  },
  {
    materialId: "paint",
    perSqft: 3.2,
    unit: "sq.ft",
    assumption:
      "3.20 sq.ft of paintable surface per sq.ft of built-up area, covering internal walls, ceilings and external faces.",
  },
  {
    materialId: "electrical",
    perSqft: 1,
    unit: "sq.ft",
    assumption:
      "Electrical work is charged against the full built-up area, at one unit per sq.ft.",
  },
  {
    materialId: "plumbing",
    perSqft: 1,
    unit: "sq.ft",
    assumption:
      "Plumbing work is charged against the full built-up area, at one unit per sq.ft.",
  },
  {
    materialId: "doors_windows",
    perSqft: 0.02,
    unit: "nos",
    assumption:
      "One door or window opening per 50 sq.ft of built-up area (0.02 openings per sq.ft).",
  },
  {
    materialId: "other",
    perSqft: null,
    unit: "lump sum",
    assumption:
      "No coefficient is applied to Other. It is included only if you enter the quantity yourself.",
  },
];

export const COEFFICIENT_BY_ID: Record<MaterialId, QuantityCoefficient> =
  QUANTITY_COEFFICIENTS.reduce(
    (acc, c) => {
      acc[c.materialId] = c;
      return acc;
    },
    {} as Record<MaterialId, QuantityCoefficient>,
  );

export interface ResolvedQuantity {
  materialId: MaterialId;
  materialLabel: string;
  unit: string;
  /** Null when nothing usable is available. */
  quantity: number | null;
  source: QuantitySource;
  sourceLabel: string;
  /** How this quantity came about, in plain words. */
  basis: string;
}

function roundQty(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Resolves the quantity for one material.
 * A manual quantity always overrides the estimated one.
 */
export function resolveQuantity(
  materialId: MaterialId,
  builtUpArea: number | null,
  manual: number | null,
): ResolvedQuantity {
  const material = MATERIAL_BY_ID[materialId];
  const coefficient = COEFFICIENT_BY_ID[materialId];

  if (manual !== null && Number.isFinite(manual) && manual > 0) {
    return {
      materialId,
      materialLabel: material.label,
      unit: material.unit,
      quantity: manual,
      source: "manual",
      sourceLabel: "Manual",
      basis: "Quantity you entered. It overrides the estimated quantity.",
    };
  }

  if (
    coefficient.perSqft !== null &&
    builtUpArea !== null &&
    Number.isFinite(builtUpArea) &&
    builtUpArea > 0
  ) {
    const quantity = roundQty(builtUpArea * coefficient.perSqft);
    return {
      materialId,
      materialLabel: material.label,
      unit: material.unit,
      quantity,
      source: "estimated",
      sourceLabel: "Estimated",
      basis: `Built-up Area × ${coefficient.perSqft} = ${builtUpArea} × ${coefficient.perSqft}. ${coefficient.assumption}`,
    };
  }

  return {
    materialId,
    materialLabel: material.label,
    unit: material.unit,
    quantity: null,
    source: "not-set",
    sourceLabel: "Not set",
    basis:
      coefficient.perSqft === null
        ? "No coefficient applies. Enter a quantity to include this line."
        : "Enter a built-up area, or a manual quantity, to include this line.",
  };
}

export const QUANTITY_ENGINE_NOTE =
  "Quantities are indicative, derived from centrally configured coefficients applied to your built-up area. They are not a bill of quantities and are not based on a structural design. Any line can be overridden manually.";
