/**
 * BUILDWISE AI — detailed cost estimate calculation layer.
 *
 * Pure logic. No React, no DOM. Everything is recomputed from the values
 * passed in, every time it is called; nothing is cached between calls.
 *
 * Cost of a component = quantity × selected rate.
 * A component is included ONLY when it has both a valid quantity (> 0) and a
 * valid rate (> 0). Anything else is listed as excluded, with the reason.
 */

import {
  formatINR,
  formatNumber,
  type BudgetStatus,
  type QualityTier,
} from "./calculator";
import {
  MATERIALS,
  MATERIAL_BY_ID,
  MATERIAL_IDS,
  getLocation,
  resolveRate,
  type CustomRates,
  type MaterialCategory,
  type MaterialId,
  type RateSourceKind,
} from "./materials";
import {
  QUANTITY_COEFFICIENTS,
  QUANTITY_ENGINE_NOTE,
  resolveQuantity,
  type QuantitySource,
} from "./quantities";

export type EstimationMethod = "quick" | "detailed";

/** Manual quantity overrides, keyed by material. */
export type ManualQuantities = Partial<Record<MaterialId, number>>;

export interface DetailedProjectInputs {
  plotLength: number | null;
  plotWidth: number | null;
  plotArea: number | null;
  builtUpArea: number;
  builtUpAreaWasEstimated: boolean;
  quality: QualityTier | "";
  qualityLabel: string;
  locationId: string;
  locationLabel: string;
  targetBudget: number | null;
}

export interface CostComponent {
  materialId: MaterialId;
  label: string;
  category: MaterialCategory;
  unit: string;
  quantity: number | null;
  quantitySource: QuantitySource;
  quantitySourceLabel: string;
  quantityBasis: string;
  rate: number | null;
  rateSource: RateSourceKind;
  rateSourceLabel: string;
  rateSourceDetail: string;
  cost: number | null;
  included: boolean;
  exclusionReason: string | null;
  formula: string;
  /** Share of the included total, 0-100. Zero when excluded. */
  sharePercent: number;
}

export interface DetailedStats {
  includedCount: number;
  excludedCount: number;
  highest: { label: string; cost: number } | null;
  lowest: { label: string; cost: number } | null;
  byCategory: { category: MaterialCategory; cost: number; percent: number }[];
}

export interface DetailedAuditStep {
  input: string;
  calculation: string;
  result: string;
}

export interface DetailedResult {
  method: "detailed";
  project: DetailedProjectInputs;
  components: CostComponent[];
  includedComponents: CostComponent[];
  excludedComponents: CostComponent[];
  totalCost: number;
  costPerSqft: number | null;
  stats: DetailedStats;
  budgetDifference: number | null;
  budgetStatus: BudgetStatus;
  budgetStatusLabel: string;
  audit: DetailedAuditStep[];
  assumptions: string[];
  calculatedAt: number;
}

export interface DetailedInput {
  project: DetailedProjectInputs;
  locationId: string;
  customRates: CustomRates;
  manualQuantities: ManualQuantities;
}

export const DETAILED_METHOD_NOTE =
  "The detailed estimate is built up from material quantities × selected rates. It never reuses the quick estimate's cost per sq.ft, so nothing is counted twice.";

export const QUICK_METHOD_NOTE =
  "The quick estimate is Built-up Area × the construction cost per sq.ft you entered. No material rates or quantities are involved.";

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Recomputes the entire detailed estimate from the values supplied. */
export function computeDetailedEstimate(input: DetailedInput): DetailedResult {
  const { project, locationId, customRates, manualQuantities } = input;
  const builtUpArea = project.builtUpArea;

  const components: CostComponent[] = MATERIAL_IDS.map((materialId) => {
    const material = MATERIAL_BY_ID[materialId];
    const quantity = resolveQuantity(
      materialId,
      builtUpArea,
      manualQuantities[materialId] ?? null,
    );
    const rate = resolveRate(materialId, locationId, customRates);

    const hasQuantity = quantity.quantity !== null && quantity.quantity > 0;
    const hasRate = rate.rate !== null && rate.rate > 0;
    const included = hasQuantity && hasRate;
    const cost = included ? round2(quantity.quantity! * rate.rate!) : null;

    let exclusionReason: string | null = null;
    if (!hasRate && !hasQuantity) {
      exclusionReason =
        "No quantity and no rate available. Enter both to include this line.";
    } else if (!hasRate) {
      exclusionReason = rate.message ?? "Rate unavailable — please enter a rate.";
    } else if (!hasQuantity) {
      exclusionReason = "Quantity not available. Enter a quantity to include this line.";
    }

    return {
      materialId,
      label: material.label,
      category: material.category,
      unit: material.unit,
      quantity: quantity.quantity,
      quantitySource: quantity.source,
      quantitySourceLabel: quantity.sourceLabel,
      quantityBasis: quantity.basis,
      rate: rate.rate,
      rateSource: rate.source,
      rateSourceLabel: rate.sourceLabel,
      rateSourceDetail: rate.sourceDetail,
      cost,
      included,
      exclusionReason,
      formula: included
        ? `${formatNumber(quantity.quantity!)} ${material.unit} × ${formatINR(rate.rate!)} = ${formatINR(cost!)}`
        : "Not included in the total.",
      sharePercent: 0,
    };
  });

  const includedComponents = components.filter((c) => c.included);
  const excludedComponents = components.filter((c) => !c.included);
  const totalCost = round2(
    includedComponents.reduce((sum, c) => sum + (c.cost ?? 0), 0),
  );

  for (const component of components) {
    component.sharePercent =
      component.included && totalCost > 0
        ? round2(((component.cost ?? 0) / totalCost) * 100)
        : 0;
  }

  const sortedByCost = [...includedComponents].sort(
    (a, b) => (b.cost ?? 0) - (a.cost ?? 0),
  );
  const highestComponent = sortedByCost[0];
  const lowestComponent = sortedByCost[sortedByCost.length - 1];

  const categoryMap = new Map<MaterialCategory, number>();
  for (const component of includedComponents) {
    categoryMap.set(
      component.category,
      (categoryMap.get(component.category) ?? 0) + (component.cost ?? 0),
    );
  }
  const byCategory = [...categoryMap.entries()]
    .map(([category, cost]) => ({
      category,
      cost: round2(cost),
      percent: totalCost > 0 ? round2((cost / totalCost) * 100) : 0,
    }))
    .sort((a, b) => b.cost - a.cost);

  const stats: DetailedStats = {
    includedCount: includedComponents.length,
    excludedCount: excludedComponents.length,
    highest: highestComponent
      ? { label: highestComponent.label, cost: highestComponent.cost ?? 0 }
      : null,
    lowest: lowestComponent
      ? { label: lowestComponent.label, cost: lowestComponent.cost ?? 0 }
      : null,
    byCategory,
  };

  let budgetDifference: number | null = null;
  let budgetStatus: BudgetStatus = "none";
  let budgetStatusLabel = "No target budget entered";
  if (project.targetBudget !== null) {
    budgetDifference = round2(project.targetBudget - totalCost);
    if (budgetDifference === 0) {
      budgetStatus = "within";
      budgetStatusLabel = "Within budget — exactly on target";
    } else if (budgetDifference > 0) {
      budgetStatus = "below";
      budgetStatusLabel = "Below budget — within your target";
    } else {
      budgetStatus = "above";
      budgetStatusLabel = "Above budget — over your target";
    }
  }

  /* --------------------------- audit trail --------------------------- */

  const audit: DetailedAuditStep[] = [];

  if (project.plotArea !== null) {
    audit.push({
      input: `Plot length = ${formatNumber(project.plotLength ?? 0)} ft, Plot width = ${formatNumber(project.plotWidth ?? 0)} ft`,
      calculation: "Plot Area = Length × Width",
      result: `${formatNumber(project.plotArea)} sq.ft`,
    });
  }

  audit.push({
    input: project.builtUpAreaWasEstimated
      ? `Estimated Built-up Area = ${formatNumber(builtUpArea)} sq.ft (editable)`
      : `Built-up area = ${formatNumber(builtUpArea)} sq.ft (entered by you)`,
    calculation:
      "Built-up area drives every estimated quantity through the published coefficients.",
    result: `${formatNumber(builtUpArea)} sq.ft`,
  });

  audit.push({
    input: `Location = ${project.locationLabel}`,
    calculation:
      "Location selects which reference rate set is used. Custom rates you saved always override it.",
    result: project.locationLabel,
  });

  for (const component of components) {
    if (component.included) {
      audit.push({
        input: `${component.label}: quantity ${formatNumber(component.quantity!)} ${component.unit} (${component.quantitySourceLabel}), rate ${formatINR(component.rate!)} per ${component.unit} (${component.rateSourceLabel})`,
        calculation: `Cost = Quantity × Rate = ${formatNumber(component.quantity!)} × ${formatNumber(component.rate!)}`,
        result: formatINR(component.cost!),
      });
    } else {
      audit.push({
        input: `${component.label}: quantity ${component.quantity === null ? "not available" : formatNumber(component.quantity)}, rate ${component.rate === null ? "not available" : formatINR(component.rate)}`,
        calculation: component.exclusionReason ?? "Excluded.",
        result: "Not included",
      });
    }
  }

  audit.push({
    input: `${includedComponents.length} included cost components`,
    calculation: "Total = sum of all included component costs",
    result: formatINR(totalCost),
  });

  if (budgetDifference !== null && project.targetBudget !== null) {
    audit.push({
      input: `Target budget = ${formatINR(project.targetBudget)}`,
      calculation: `Difference = Target Budget − Estimated Cost = ${formatNumber(project.targetBudget)} − ${formatNumber(totalCost)}`,
      result: `${formatINR(budgetDifference)} (${budgetStatusLabel})`,
    });
  } else {
    audit.push({
      input: "Target budget = not entered",
      calculation: "Budget comparison skipped because no target budget was given.",
      result: "No budget comparison",
    });
  }

  const assumptions = [
    QUANTITY_ENGINE_NOTE,
    DETAILED_METHOD_NOTE,
    ...QUANTITY_COEFFICIENTS.filter((c) => c.perSqft !== null).map(
      (c) => `${MATERIAL_BY_ID[c.materialId].label}: ${c.assumption}`,
    ),
  ];

  return {
    method: "detailed",
    project: {
      ...project,
      locationLabel: getLocation(locationId)?.label ?? project.locationLabel,
    },
    components,
    includedComponents,
    excludedComponents,
    totalCost,
    costPerSqft: builtUpArea > 0 ? round2(totalCost / builtUpArea) : null,
    stats,
    budgetDifference,
    budgetStatus,
    budgetStatusLabel,
    audit,
    assumptions,
    calculatedAt: Date.now(),
  };
}

/* ------------------------------------------------------------------ */
/* Material quantity summary                                           */
/* ------------------------------------------------------------------ */

export interface QuantitySummaryRow {
  label: string;
  unit: string;
  quantity: number | null;
  source: QuantitySource;
  sourceLabel: string;
}

export function quantitySummary(result: DetailedResult): QuantitySummaryRow[] {
  return result.components.map((c) => ({
    label: c.label,
    unit: c.unit,
    quantity: c.quantity,
    source: c.quantitySource,
    sourceLabel: c.quantitySourceLabel,
  }));
}

/* ------------------------------------------------------------------ */
/* Price impact simulator                                              */
/* ------------------------------------------------------------------ */

export interface PriceImpact {
  materialId: MaterialId;
  materialLabel: string;
  unit: string;
  oldRate: number | null;
  newRate: number;
  quantity: number | null;
  oldTotal: number;
  newTotal: number;
  difference: number;
  percentChange: number;
  applicable: boolean;
  message: string | null;
}

/**
 * Recomputes the total with one material's rate replaced, leaving every other
 * value exactly as it is. Nothing is stored; the real estimate is untouched.
 */
export function simulatePriceImpact(
  result: DetailedResult,
  materialId: MaterialId,
  newRate: number,
): PriceImpact {
  const material = MATERIAL_BY_ID[materialId];
  const component = result.components.find((c) => c.materialId === materialId);
  const oldTotal = result.totalCost;

  if (!component || component.quantity === null || component.quantity <= 0) {
    return {
      materialId,
      materialLabel: material.label,
      unit: material.unit,
      oldRate: component?.rate ?? null,
      newRate,
      quantity: component?.quantity ?? null,
      oldTotal,
      newTotal: oldTotal,
      difference: 0,
      percentChange: 0,
      applicable: false,
      message:
        "This material has no quantity in the current estimate, so changing its rate has no effect.",
    };
  }

  const newComponentCost = round2(component.quantity * newRate);
  const oldComponentCost = component.included ? (component.cost ?? 0) : 0;
  const newTotal = round2(oldTotal - oldComponentCost + newComponentCost);
  const difference = round2(newTotal - oldTotal);
  const percentChange = oldTotal > 0 ? round2((difference / oldTotal) * 100) : 0;

  return {
    materialId,
    materialLabel: material.label,
    unit: material.unit,
    oldRate: component.rate,
    newRate,
    quantity: component.quantity,
    oldTotal,
    newTotal,
    difference,
    percentChange,
    applicable: true,
    message: component.included
      ? null
      : "This line was previously excluded for want of a rate; the simulated rate brings it into the total.",
  };
}

export const MATERIAL_CATEGORIES: MaterialCategory[] = [
  ...new Set(MATERIALS.map((m) => m.category)),
];

/* ------------------------------------------------------------------ */
/* Validation for the detailed method                                  */
/* ------------------------------------------------------------------ */

export type DetailedField =
  | "plotLength"
  | "plotWidth"
  | "builtUpArea"
  | "quality"
  | "targetBudget";

export type DetailedFieldErrors = Partial<Record<DetailedField, string>>;

/**
 * The detailed method needs geometry, a built-up area and a quality choice.
 * It deliberately does NOT need the quick method's cost per sq.ft — that rate
 * is never mixed into a detailed estimate.
 */
export function validateDetailedForm(values: {
  plotLength: string;
  plotWidth: string;
  builtUpArea: string;
  quality: string;
  targetBudget: string;
}): DetailedFieldErrors {
  const errors: DetailedFieldErrors = {};

  const numeric: {
    field: DetailedField;
    raw: string;
    required: boolean;
    missing: string;
    invalid: string;
    nonPositive: string;
  }[] = [
    {
      field: "plotLength",
      raw: values.plotLength,
      required: true,
      missing: "Please enter the plot length.",
      invalid: "Plot length should be a number, for example 40.",
      nonPositive: "Plot length must be greater than 0.",
    },
    {
      field: "plotWidth",
      raw: values.plotWidth,
      required: true,
      missing: "Please enter the plot width.",
      invalid: "Plot width should be a number, for example 30.",
      nonPositive: "Plot width must be greater than 0.",
    },
    {
      field: "builtUpArea",
      raw: values.builtUpArea,
      required: true,
      missing:
        "Please enter the built-up area, or use Estimate Built-up Area to fill it in.",
      invalid: "Built-up area should be a number, for example 1200.",
      nonPositive: "Built-up area must be greater than 0.",
    },
    {
      field: "targetBudget",
      raw: values.targetBudget,
      required: false,
      missing: "",
      invalid: "Target budget should be a number, for example 2500000.",
      nonPositive: "Target budget must be greater than 0.",
    },
  ];

  for (const rule of numeric) {
    const trimmed = rule.raw.trim();
    if (trimmed === "") {
      if (rule.required) errors[rule.field] = rule.missing;
      continue;
    }
    const value = Number(trimmed);
    if (!Number.isFinite(value)) {
      errors[rule.field] = rule.invalid;
      continue;
    }
    if (value <= 0) errors[rule.field] = rule.nonPositive;
  }

  if (values.quality === "") {
    errors.quality = "Please choose a construction quality.";
  }

  return errors;
}
