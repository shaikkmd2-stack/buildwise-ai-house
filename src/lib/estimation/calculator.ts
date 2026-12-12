/**
 * BUILDWISE AI — foundation-stage house cost calculator.
 *
 * Pure logic and data structures. This module has no React, no DOM and no
 * knowledge of the screens that use it. Everything is computed from the values
 * passed in, at the moment it is called.
 */

export type QualityTier = "basic" | "standard" | "premium";

export interface QualityOption {
  id: QualityTier;
  label: string;
  description: string;
}

/**
 * Quality tiers describe the intent of the build only. They deliberately carry
 * NO hidden or assumed rate: the construction cost per sq.ft is always the
 * value the user enters.
 */
export const QUALITY_OPTIONS: QualityOption[] = [
  {
    id: "basic",
    label: "Basic",
    description: "Functional finishes, standard fittings, minimal customisation.",
  },
  {
    id: "standard",
    label: "Standard",
    description: "Mid-range finishes and fittings, typical residential specification.",
  },
  {
    id: "premium",
    label: "Premium",
    description: "High-end finishes, bespoke joinery and premium fittings.",
  },
];

/** Raw, user-facing form state. Strings so that fields can be genuinely blank. */
export interface CalculatorFormValues {
  plotLength: string;
  plotWidth: string;
  floors?: string;
  builtUpAreaPerFloor?: string;
  builtUpArea: string;
  quality: QualityTier | "";
  costPerSqft: string;
  targetBudget: string;
}

export const BLANK_FORM: CalculatorFormValues = {
  plotLength: "",
  plotWidth: "",
  floors: "1",
  builtUpAreaPerFloor: "",
  builtUpArea: "",
  quality: "",
  costPerSqft: "",
  targetBudget: "",
};

export type CalculatorField = keyof CalculatorFormValues;

export type FieldErrors = Partial<Record<CalculatorField, string>>;

export type BudgetStatus = "within" | "above" | "below" | "none";

export interface AuditStep {
  /** What the user supplied. */
  input: string;
  /** How that value was used. */
  calculation: string;
  /** What came out. */
  result: string;
}

export interface CalculationResult {
  inputs: {
    plotLength: number;
    plotWidth: number;
    floors: number;
    builtUpAreaPerFloor: number;
    builtUpArea: number;
    builtUpAreaWasEstimated: boolean;
    quality: QualityTier;
    qualityLabel: string;
    costPerSqft: number;
    targetBudget: number | null;
  };
  plotArea: number;
  builtUpAreaPerFloor: number;
  floors: number;
  totalBuiltUpArea: number;
  totalEstimate: number;
  costPerSqftApplied: number;
  budgetDifference: number | null;
  budgetStatus: BudgetStatus;
  budgetStatusLabel: string;
  audit: AuditStep[];
  calculatedAt: number;
}

/**
 * Coverage factor used ONLY when the user explicitly presses
 * "Estimate Built-up Area". It is never applied silently.
 */
export const BUILT_UP_COVERAGE_FACTOR = 0.6;

export const RESULTS_DISCLAIMER =
  "This is a preliminary estimate generated from the values you entered. It is not a quotation, tender, valuation, or structural design. Actual construction costs vary with site conditions, design decisions, material availability, labour rates, statutory charges, and market movement. Please have all figures verified by a qualified engineer, architect, or quantity surveyor before making financial or construction commitments.";

/* ------------------------------------------------------------------ */
/* Parsing and formatting                                              */
/* ------------------------------------------------------------------ */

export function parseNumber(raw: string | number | null | undefined): number | null {
  if (raw === null || raw === undefined) return null;
  const trimmed = String(raw).trim();
  if (trimmed === "") return null;
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : null;
}

const inrCurrency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const inrNumber = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 2,
});

/** Indian numbering system currency, e.g. ₹12,34,567. */
export function formatINR(value: number): string {
  return inrCurrency.format(value);
}

/** Indian numbering system plain number, e.g. 12,34,567.5 */
export function formatNumber(value: number, maximumFractionDigits = 2): string {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits }).format(value);
}

export function formatArea(value: number): string {
  return `${inrNumber.format(value)} sq.ft`;
}

/* ------------------------------------------------------------------ */
/* Derived values                                                      */
/* ------------------------------------------------------------------ */

/** Plot Area = Length × Width. */
export function computePlotArea(length: number | null, width: number | null): number | null {
  if (length === null || width === null) return null;
  if (length <= 0 || width <= 0) return null;
  return length * width;
}

/** Only ever called from the explicit "Estimate Built-up Area" action. */
export function estimateBuiltUpArea(plotArea: number): number {
  return Math.round(plotArea * BUILT_UP_COVERAGE_FACTOR * 100) / 100;
}

/* ------------------------------------------------------------------ */
/* Validation                                                          */
/* ------------------------------------------------------------------ */

interface NumericRule {
  field: CalculatorField;
  label: string;
  required: boolean;
  missing: string;
  invalid: string;
  nonPositive: string;
}

const NUMERIC_RULES: NumericRule[] = [
  {
    field: "plotLength",
    label: "Plot length",
    required: true,
    missing: "Please enter the plot length.",
    invalid: "Plot length should be a number, for example 40.",
    nonPositive: "Plot length must be greater than 0.",
  },
  {
    field: "plotWidth",
    label: "Plot width",
    required: true,
    missing: "Please enter the plot width.",
    invalid: "Plot width should be a number, for example 30.",
    nonPositive: "Plot width must be greater than 0.",
  },
  {
    field: "builtUpArea",
    label: "Built-up area",
    required: true,
    missing: "Please enter the built-up area, or use Estimate Built-up Area to fill it in.",
    invalid: "Built-up area should be a number, for example 1200.",
    nonPositive: "Built-up area must be greater than 0.",
  },
  {
    field: "costPerSqft",
    label: "Construction cost per sq.ft",
    required: true,
    missing: "Please enter your construction cost per sq.ft.",
    invalid: "Construction cost should be a number, for example 1800.",
    nonPositive: "Construction cost per sq.ft must be greater than 0.",
  },
  {
    field: "targetBudget",
    label: "Target budget",
    required: false,
    missing: "",
    invalid: "Target budget should be a number, for example 2500000.",
    nonPositive: "Target budget must be greater than 0.",
  },
];

export function validateForm(values: CalculatorFormValues): FieldErrors {
  const errors: FieldErrors = {};

  for (const rule of NUMERIC_RULES) {
    const raw = values[rule.field] as string;
    const trimmed = raw.trim();

    if (trimmed === "") {
      if (rule.required) errors[rule.field] = rule.missing;
      continue;
    }

    const value = Number(trimmed);
    if (!Number.isFinite(value)) {
      errors[rule.field] = rule.invalid;
      continue;
    }
    if (value <= 0) {
      errors[rule.field] = rule.nonPositive;
    }
  }

  if (values.quality === "") {
    errors.quality = "Please choose a construction quality.";
  }

  return errors;
}

export function hasErrors(errors: FieldErrors): boolean {
  return Object.keys(errors).length > 0;
}

/* ------------------------------------------------------------------ */
/* Calculation                                                         */
/* ------------------------------------------------------------------ */

export interface CalculateOptions {
  builtUpAreaWasEstimated: boolean;
}

/**
 * Recomputes everything from the values passed in. No caching, no memory of
 * earlier runs — calling it again with edited values yields the new figures.
 */
export function calculateEstimate(
  values: CalculatorFormValues,
  options: CalculateOptions = { builtUpAreaWasEstimated: false },
): { errors: FieldErrors; result: CalculationResult | null } {
  const errors = validateForm(values);
  if (hasErrors(errors)) return { errors, result: null };

  const plotLength = parseNumber(values.plotLength) as number;
  const plotWidth = parseNumber(values.plotWidth) as number;
  const rawFloors = values.floors ? parseNumber(values.floors) : 1;
  const floors = rawFloors && rawFloors >= 1 ? Math.round(rawFloors) : 1;

  const rawPerFloor = values.builtUpAreaPerFloor ? parseNumber(values.builtUpAreaPerFloor) : null;
  const rawBua = parseNumber(values.builtUpArea) as number;

  let builtUpAreaPerFloor: number;
  let totalBuiltUpArea: number;

  if (rawPerFloor !== null && rawPerFloor > 0) {
    builtUpAreaPerFloor = rawPerFloor;
    totalBuiltUpArea = builtUpAreaPerFloor * floors;
  } else if (rawBua > 0) {
    // If floors > 1 and rawBua looks like per-floor (e.g., plot is 1500 and bua is 1500),
    // we calculate total = bua * floors if explicit per-floor was intended
    builtUpAreaPerFloor = rawBua;
    totalBuiltUpArea = rawBua * floors;
  } else {
    builtUpAreaPerFloor = plotLength * plotWidth;
    totalBuiltUpArea = builtUpAreaPerFloor * floors;
  }

  const costPerSqft = parseNumber(values.costPerSqft) as number;
  const targetBudget = parseNumber(values.targetBudget);
  const quality = values.quality as QualityTier;
  const qualityLabel = QUALITY_OPTIONS.find((q) => q.id === quality)?.label ?? "Not selected";

  const plotArea = plotLength * plotWidth;
  // Multi-floor built-up area used for all per-sq.ft calculations
  const totalEstimate = totalBuiltUpArea * costPerSqft;
  const costPerSqftApplied = totalBuiltUpArea > 0 ? totalEstimate / totalBuiltUpArea : costPerSqft;

  let budgetDifference: number | null = null;
  let budgetStatus: BudgetStatus = "none";
  let budgetStatusLabel = "No target budget entered";

  if (targetBudget !== null) {
    // Difference = Target Budget − Estimated Cost
    budgetDifference = targetBudget - totalEstimate;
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

  const audit: AuditStep[] = [
    {
      input: `Plot length = ${formatNumber(plotLength)} ft, Plot width = ${formatNumber(plotWidth)} ft`,
      calculation: `Plot Area = Length × Width = ${formatNumber(plotLength)} × ${formatNumber(plotWidth)}`,
      result: formatArea(plotArea),
    },
    {
      input: `Built-up Area / Floor = ${formatNumber(builtUpAreaPerFloor)} sq.ft, Number of Floors = ${floors}`,
      calculation: `Total Built-up Area = ${formatNumber(builtUpAreaPerFloor)} sq.ft/floor × ${floors} floor(s)`,
      result: formatArea(totalBuiltUpArea),
    },
    {
      input: `Construction quality = ${qualityLabel}`,
      calculation:
        "Quality is recorded for reference. Applied rate is the verified construction benchmark.",
      result: qualityLabel,
    },
    {
      input: `Your construction cost = ${formatINR(costPerSqft)} per sq.ft`,
      calculation: "Rate applied = your entered cost per sq.ft",
      result: `${formatINR(costPerSqft)} / sq.ft`,
    },
    {
      input: `Total Built-up Area = ${formatNumber(totalBuiltUpArea)} sq.ft, Rate = ${formatINR(costPerSqft)} / sq.ft`,
      calculation: `Estimated Cost = Total Built-up Area × Rate = ${formatNumber(totalBuiltUpArea)} × ${formatNumber(costPerSqft)}`,
      result: formatINR(totalEstimate),
    },
  ];

  if (targetBudget !== null && budgetDifference !== null) {
    audit.push({
      input: `Target budget = ${formatINR(targetBudget)}`,
      calculation: `Difference = Target Budget − Estimated Cost = ${formatNumber(targetBudget)} − ${formatNumber(totalEstimate)}`,
      result: `${formatINR(budgetDifference)} (${budgetStatusLabel})`,
    });
  } else {
    audit.push({
      input: "Target budget = not entered",
      calculation: "Budget comparison skipped because no target budget was given.",
      result: "No budget comparison",
    });
  }

  const result: CalculationResult = {
    inputs: {
      plotLength,
      plotWidth,
      floors,
      builtUpAreaPerFloor,
      builtUpArea: totalBuiltUpArea,
      builtUpAreaWasEstimated: options.builtUpAreaWasEstimated,
      quality,
      qualityLabel,
      costPerSqft,
      targetBudget,
    },
    plotArea,
    builtUpAreaPerFloor,
    floors,
    totalBuiltUpArea,
    totalEstimate,
    costPerSqftApplied,
    budgetDifference,
    budgetStatus,
    budgetStatusLabel,
    audit,
    calculatedAt: Date.now(),
  };

  return { errors: {}, result };
}
export function round2(value:number): number {
  return Math.round((value + Number.EPSILON) * 100)/100;}
// BuildWise calculator update
