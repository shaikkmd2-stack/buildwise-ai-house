/**
 * BUILDWISE AI — house planning inputs and the house cost analysis engine.
 *
 * Pure logic and data. No React, no DOM. Everything is recomputed from the
 * values passed in, every single time. Nothing is cached, nothing is assumed
 * silently: every coefficient and allowance used here is exported so the UI can
 * show it to the user.
 *
 * No double counting:
 *  - The base construction cost (Built-up Area × your cost per sq.ft) covers the
 *    ordinary shell: structure, foundation, roofing, walls, basic flooring,
 *    basic electrical and plumbing, doors and windows, and civil labour.
 *  - Room, parking, lift, staircase, basement and extra-feature allowances are
 *    listed separately and only cover work BEYOND that base shell.
 */

import {
  formatINR,
  formatNumber,
  type BudgetStatus,
  type QualityTier,
} from "./calculator";
import {
  MATERIAL_IDS,
  MATERIAL_BY_ID,
  getLocation,
  resolveRate,
  type CustomRates,
  type MaterialId,
} from "./materials";
import { resolveQuantity, type QuantitySource } from "./quantities";

/* ------------------------------------------------------------------ */
/* Form shape                                                          */
/* ------------------------------------------------------------------ */

export type BuiltUpMode = "known" | "estimate" | "";

export type RoomId =
  | "bedrooms"
  | "bathrooms"
  | "kitchens"
  | "livingRooms"
  | "diningRooms"
  | "guestRooms"
  | "poojaRooms"
  | "studyRooms"
  | "storeRooms"
  | "utilityRooms"
  | "balconies";

export interface RoomDefinition {
  id: RoomId;
  label: string;
  /** Indicative fit-out allowance per room, over and above the base shell. */
  allowance: number;
  note: string;
}

export const ROOM_DEFINITIONS: RoomDefinition[] = [
  {
    id: "bedrooms",
    label: "Bedrooms",
    allowance: 20000,
    note: "Wardrobe niche, extra points and finishing allowance per bedroom.",
  },
  {
    id: "bathrooms",
    label: "Bathrooms",
    allowance: 35000,
    note: "Sanitary ware, CP fittings and waterproofing allowance per bathroom.",
  },
  {
    id: "kitchens",
    label: "Kitchens",
    allowance: 60000,
    note: "Counter, sink, plumbing and electrical points allowance per kitchen.",
  },
  {
    id: "livingRooms",
    label: "Living rooms",
    allowance: 25000,
    note: "Additional lighting and finishing allowance per living room.",
  },
  {
    id: "diningRooms",
    label: "Dining rooms",
    allowance: 15000,
    note: "Additional lighting and finishing allowance per dining room.",
  },
  {
    id: "guestRooms",
    label: "Guest rooms",
    allowance: 20000,
    note: "Fit-out allowance per guest room.",
  },
  {
    id: "poojaRooms",
    label: "Pooja rooms",
    allowance: 25000,
    note: "Joinery and detailing allowance per pooja room.",
  },
  {
    id: "studyRooms",
    label: "Study rooms",
    allowance: 15000,
    note: "Points and joinery allowance per study room.",
  },
  {
    id: "storeRooms",
    label: "Store rooms",
    allowance: 10000,
    note: "Shelving and finishing allowance per store room.",
  },
  {
    id: "utilityRooms",
    label: "Utility / laundry rooms",
    allowance: 15000,
    note: "Washing point, drainage and finishing allowance per utility room.",
  },
  {
    id: "balconies",
    label: "Balconies",
    allowance: 18000,
    note: "Railing, waterproofing and flooring allowance per balcony.",
  },
];

export type RoomCounts = Record<RoomId, string>;

export const BLANK_ROOMS: RoomCounts = ROOM_DEFINITIONS.reduce((acc, r) => {
  acc[r.id] = "";
  return acc;
}, {} as RoomCounts);

export type FeatureId =
  | "modular_kitchen"
  | "premium_flooring"
  | "false_ceiling"
  | "interior_work"
  | "exterior_work"
  | "electrical_work"
  | "plumbing_work"
  | "solar_system"
  | "water_tank"
  | "borewell"
  | "compound_wall"
  | "main_gate";

export type CostCategory =
  | "Civil / Structure"
  | "Foundation"
  | "Flooring"
  | "Walls & Painting"
  | "Doors & Windows"
  | "Electrical"
  | "Plumbing"
  | "Kitchen"
  | "Bathroom"
  | "Roofing"
  | "Labour"
  | "Other requirements";

export interface FeatureDefinition {
  id: FeatureId;
  label: string;
  category: CostCategory;
  /** "perSqft" multiplies built-up area; "lump" is a one-off allowance. */
  mode: "perSqft" | "lump";
  value: number;
  note: string;
}

export const FEATURE_DEFINITIONS: FeatureDefinition[] = [
  {
    id: "modular_kitchen",
    label: "Modular kitchen",
    category: "Kitchen",
    mode: "lump",
    value: 250000,
    note: "Modular cabinetry, counter and hardware, over the basic kitchen allowance.",
  },
  {
    id: "premium_flooring",
    label: "Premium flooring",
    category: "Flooring",
    mode: "perSqft",
    value: 120,
    note: "Upgrade over the basic flooring already inside your base rate.",
  },
  {
    id: "false_ceiling",
    label: "False ceiling",
    category: "Other requirements",
    mode: "perSqft",
    value: 85,
    note: "Gypsum / POP ceiling with cove lighting provision.",
  },
  {
    id: "interior_work",
    label: "Interior work",
    category: "Other requirements",
    mode: "perSqft",
    value: 350,
    note: "Loose and fitted interiors beyond civil finishing.",
  },
  {
    id: "exterior_work",
    label: "Exterior work",
    category: "Walls & Painting",
    mode: "perSqft",
    value: 90,
    note: "Facade treatment, texture and external finishing.",
  },
  {
    id: "electrical_work",
    label: "Electrical work (upgrade)",
    category: "Electrical",
    mode: "perSqft",
    value: 60,
    note: "Additional points, better wiring and fittings over the base provision.",
  },
  {
    id: "plumbing_work",
    label: "Plumbing work (upgrade)",
    category: "Plumbing",
    mode: "perSqft",
    value: 55,
    note: "Additional lines and better fittings over the base provision.",
  },
  {
    id: "solar_system",
    label: "Solar system",
    category: "Other requirements",
    mode: "lump",
    value: 180000,
    note: "Rooftop solar with inverter, typical small residential capacity.",
  },
  {
    id: "water_tank",
    label: "Water tank",
    category: "Other requirements",
    mode: "lump",
    value: 45000,
    note: "Overhead and/or underground storage with pump.",
  },
  {
    id: "borewell",
    label: "Borewell",
    category: "Other requirements",
    mode: "lump",
    value: 120000,
    note: "Boring, casing and submersible pump.",
  },
  {
    id: "compound_wall",
    label: "Compound wall",
    category: "Other requirements",
    mode: "lump",
    value: 200000,
    note: "Boundary wall around the plot with plaster and paint.",
  },
  {
    id: "main_gate",
    label: "Main gate",
    category: "Other requirements",
    mode: "lump",
    value: 60000,
    note: "Fabricated main gate with fittings.",
  },
];

export const FEATURE_BY_ID: Record<FeatureId, FeatureDefinition> =
  FEATURE_DEFINITIONS.reduce((acc, f) => {
    acc[f.id] = f;
    return acc;
  }, {} as Record<FeatureId, FeatureDefinition>);

export interface HousePlanValues {
  plotLength: string;
  plotWidth: string;
  builtUpMode: BuiltUpMode;
  builtUpArea: string;
  floors: string;
  basement: boolean;
  staircase: boolean;
  lift: boolean;
  parking: string;
  rooms: RoomCounts;
  locationId: string;
  quality: QualityTier | "";
  costPerSqft: string;
  totalBudget: string;
  features: FeatureId[];
}

export const BLANK_HOUSE_PLAN: HousePlanValues = {
  plotLength: "",
  plotWidth: "",
  builtUpMode: "",
  builtUpArea: "",
  floors: "",
  basement: false,
  staircase: false,
  lift: false,
  parking: "",
  rooms: { ...BLANK_ROOMS },
  locationId: "national",
  quality: "",
  costPerSqft: "",
  totalBudget: "",
  features: [],
};

/** Example values — inserted ONLY when the user presses "Load Demo Example". */
export const DEMO_HOUSE_PLAN: HousePlanValues = {
  plotLength: "40",
  plotWidth: "30",
  builtUpMode: "known",
  builtUpArea: "1800",
  floors: "2",
  basement: false,
  staircase: true,
  lift: false,
  parking: "1",
  rooms: {
    bedrooms: "3",
    bathrooms: "3",
    kitchens: "1",
    livingRooms: "1",
    diningRooms: "1",
    guestRooms: "1",
    poojaRooms: "1",
    studyRooms: "1",
    storeRooms: "1",
    utilityRooms: "1",
    balconies: "2",
  },
  locationId: "hyderabad",
  quality: "standard",
  costPerSqft: "1800",
  totalBudget: "4000000",
  features: ["modular_kitchen", "false_ceiling", "water_tank", "compound_wall"],
};

/* ------------------------------------------------------------------ */
/* Coefficients (all visible to the user)                              */
/* ------------------------------------------------------------------ */

/** Share of the base construction cost taken by each category. Sums to 1. */
export const BASE_CATEGORY_SHARES: { category: CostCategory; share: number }[] = [
  { category: "Civil / Structure", share: 0.3 },
  { category: "Foundation", share: 0.1 },
  { category: "Labour", share: 0.15 },
  { category: "Roofing", share: 0.06 },
  { category: "Walls & Painting", share: 0.1 },
  { category: "Flooring", share: 0.08 },
  { category: "Doors & Windows", share: 0.07 },
  { category: "Electrical", share: 0.07 },
  { category: "Plumbing", share: 0.07 },
];

/** Finish uplift applied to finish categories only, by quality tier. */
export const QUALITY_FINISH_FACTOR: Record<QualityTier, number> = {
  basic: 0.9,
  standard: 1,
  premium: 1.25,
};

export const QUALITY_ADJUSTED_CATEGORIES: CostCategory[] = [
  "Flooring",
  "Walls & Painting",
  "Doors & Windows",
];

export const PARKING_ALLOWANCE = 80000;
export const STAIRCASE_ALLOWANCE = 120000;
export const LIFT_ALLOWANCE = 650000;
/** Basement is costed as 60% of plot area at 45% of your own rate per sq.ft. */
export const BASEMENT_COVERAGE = 0.6;
export const BASEMENT_RATE_FACTOR = 0.45;

/** Built-up estimation: coverage of plot area per floor. */
export const PLOT_COVERAGE_FACTOR = 0.6;

export const COST_RANGE_SPREAD = 0.1;

export const HOUSE_DISCLAIMER =
  "BUILDWISE AI provides preliminary/indicative estimates for planning purposes only. Actual construction costs can vary based on location, design, site conditions, material selection, labour, contractor rates, taxes, approvals and other project-specific factors. This is not a professional architectural, engineering, BOQ or legal estimate.";

export const RANGE_NOTE =
  "Preliminary estimate based on the information provided. Actual construction cost may vary.";

/* ------------------------------------------------------------------ */
/* Parsing, validation                                                 */
/* ------------------------------------------------------------------ */

function num(raw: string): number | null {
  const t = raw.trim();
  if (t === "") return null;
  const v = Number(t);
  return Number.isFinite(v) ? v : null;
}

export type HousePlanField =
  | "plotLength"
  | "plotWidth"
  | "builtUpArea"
  | "builtUpMode"
  | "floors"
  | "parking"
  | "quality"
  | "costPerSqft"
  | "totalBudget"
  | RoomId;

export type HousePlanErrors = Partial<Record<HousePlanField, string>>;

export const REQUIRED_FIELDS: HousePlanField[] = [
  "plotLength",
  "plotWidth",
  "builtUpArea",
  "floors",
  "quality",
  "costPerSqft",
];

export function computePlotAreaFrom(values: HousePlanValues): number | null {
  const l = num(values.plotLength);
  const w = num(values.plotWidth);
  if (l === null || w === null || l <= 0 || w <= 0) return null;
  return Math.round(l * w * 100) / 100;
}

/**
 * Indicative built-up area from the plot and the number of floors.
 * Only ever called when the user explicitly chooses "Estimate my built-up area".
 */
export function estimateBuiltUpFromPlan(values: HousePlanValues): {
  area: number | null;
  explanation: string;
} {
  const plotArea = computePlotAreaFrom(values);
  const floors = num(values.floors);
  if (plotArea === null) {
    return {
      area: null,
      explanation: "Enter the plot length and width first.",
    };
  }
  if (floors === null || floors <= 0) {
    return {
      area: null,
      explanation: "Enter the number of floors first.",
    };
  }
  const area = Math.round(plotArea * PLOT_COVERAGE_FACTOR * floors * 100) / 100;
  return {
    area,
    explanation: `Plot Area ${formatNumber(plotArea)} sq.ft × ${PLOT_COVERAGE_FACTOR} coverage × ${formatNumber(floors)} floor(s) = ${formatNumber(area)} sq.ft. You can edit this value.`,
  };
}

export function validateHousePlan(values: HousePlanValues): HousePlanErrors {
  const errors: HousePlanErrors = {};

  const numeric: {
    field: HousePlanField;
    raw: string;
    required: boolean;
    missing: string;
    invalid: string;
    positive: boolean;
  }[] = [
    {
      field: "plotLength",
      raw: values.plotLength,
      required: true,
      missing: "Please enter the plot length.",
      invalid: "Plot length should be a number, for example 40.",
      positive: true,
    },
    {
      field: "plotWidth",
      raw: values.plotWidth,
      required: true,
      missing: "Please enter the plot width.",
      invalid: "Plot width should be a number, for example 30.",
      positive: true,
    },
    {
      field: "builtUpArea",
      raw: values.builtUpArea,
      required: true,
      missing:
        "Please enter the built-up area, or choose “Estimate my built-up area”.",
      invalid: "Built-up area should be a number, for example 1800.",
      positive: true,
    },
    {
      field: "floors",
      raw: values.floors,
      required: true,
      missing: "Please enter the number of floors.",
      invalid: "Number of floors should be a whole number, for example 2.",
      positive: true,
    },
    {
      field: "parking",
      raw: values.parking,
      required: false,
      missing: "",
      invalid: "Parking spaces should be a number, for example 1.",
      positive: false,
    },
    {
      field: "costPerSqft",
      raw: values.costPerSqft,
      required: true,
      missing: "Please enter your construction cost per sq.ft.",
      invalid: "Construction cost should be a number, for example 1800.",
      positive: true,
    },
    {
      field: "totalBudget",
      raw: values.totalBudget,
      required: false,
      missing: "",
      invalid: "Total budget should be a number, for example 4000000.",
      positive: false,
    },
  ];

  for (const rule of numeric) {
    const t = rule.raw.trim();
    if (t === "") {
      if (rule.required) errors[rule.field] = rule.missing;
      continue;
    }
    const v = Number(t);
    if (!Number.isFinite(v)) {
      errors[rule.field] = rule.invalid;
      continue;
    }
    if (v < 0) {
      errors[rule.field] = "Please enter a positive number — negatives are not allowed.";
      continue;
    }
    if (rule.positive && v <= 0) {
      errors[rule.field] = "This value must be greater than 0.";
    }
  }

  for (const room of ROOM_DEFINITIONS) {
    const raw = values.rooms[room.id]?.trim() ?? "";
    if (raw === "") continue;
    const v = Number(raw);
    if (!Number.isFinite(v)) {
      errors[room.id] = `${room.label} should be a number.`;
    } else if (v < 0) {
      errors[room.id] = "Negative numbers are not allowed.";
    }
  }

  if (values.quality === "") {
    errors.quality = "Please choose a construction quality.";
  }

  return errors;
}

/* ------------------------------------------------------------------ */
/* Analysis result                                                     */
/* ------------------------------------------------------------------ */

export interface CostLine {
  label: string;
  category: CostCategory;
  detail: string;
  amount: number;
}

export interface CategoryTotal {
  category: CostCategory;
  amount: number;
  percent: number;
}

export interface MaterialSummaryRow {
  materialId: MaterialId;
  label: string;
  unit: string;
  quantity: number | null;
  quantitySource: QuantitySource;
  quantitySourceLabel: string;
  rate: number | null;
  rateSourceLabel: string;
  rateSourceDetail: string;
  cost: number | null;
  message: string | null;
}

export interface HouseAuditStep {
  input: string;
  calculation: string;
  result: string;
}

export interface HouseInsight {
  title: string;
  body: string;
  tone: "info" | "warning" | "positive";
}

export interface HouseAnalysis {
  method: "house";
  plan: HousePlanValues;
  summary: {
    plotArea: number | null;
    builtUpArea: number;
    builtUpWasEstimated: boolean;
    floors: number;
    basement: boolean;
    staircase: boolean;
    lift: boolean;
    parking: number;
    rooms: { id: RoomId; label: string; count: number }[];
    locationLabel: string;
    qualityLabel: string;
    quality: QualityTier;
    costPerSqft: number;
    budget: number | null;
    featureLabels: string[];
  };
  baseCost: number;
  qualityAdjustment: number;
  roomAllowanceTotal: number;
  buildingAllowanceTotal: number;
  featureTotal: number;
  totalCost: number;
  effectiveCostPerSqft: number;
  rangeLow: number;
  rangeHigh: number;
  lines: CostLine[];
  categories: CategoryTotal[];
  budgetDifference: number | null;
  budgetPercent: number | null;
  budgetStatus: BudgetStatus;
  budgetStatusLabel: string;
  materials: MaterialSummaryRow[];
  insights: HouseInsight[];
  audit: HouseAuditStep[];
  calculatedAt: number;
}

function r2(v: number): number {
  return Math.round(v * 100) / 100;
}

export interface AnalyzeContext {
  customRates: CustomRates;
  manualQuantities: Partial<Record<MaterialId, number>>;
}

/** Recomputes the whole analysis from the current plan and current rates. */
export function analyzeHousePlan(
  values: HousePlanValues,
  context: AnalyzeContext,
): HouseAnalysis {
  const plotArea = computePlotAreaFrom(values);
  const builtUpArea = num(values.builtUpArea) ?? 0;
  const floors = num(values.floors) ?? 0;
  const parking = num(values.parking) ?? 0;
  const costPerSqft = num(values.costPerSqft) ?? 0;
  const budget = num(values.totalBudget);
  const quality = (values.quality || "standard") as QualityTier;
  const qualityLabel = quality.charAt(0).toUpperCase() + quality.slice(1);
  const locationLabel = getLocation(values.locationId)?.label ?? "Not selected";

  const lines: CostLine[] = [];

  /* 1. Base shell, split across categories. */
  const baseCost = r2(builtUpArea * costPerSqft);
  const finishFactor = QUALITY_FINISH_FACTOR[quality];
  let qualityAdjustment = 0;

  for (const { category, share } of BASE_CATEGORY_SHARES) {
    const amount = r2(baseCost * share);
    lines.push({
      label: `${category} (base shell)`,
      category,
      detail: `${(share * 100).toFixed(0)}% of base construction cost (${formatINR(baseCost)})`,
      amount,
    });
    if (QUALITY_ADJUSTED_CATEGORIES.includes(category) && finishFactor !== 1) {
      const uplift = r2(amount * (finishFactor - 1));
      qualityAdjustment += uplift;
      lines.push({
        label: `${category} — ${qualityLabel} quality adjustment`,
        category,
        detail: `${formatINR(amount)} × (${finishFactor} − 1)`,
        amount: uplift,
      });
    }
  }
  qualityAdjustment = r2(qualityAdjustment);

  /* 2. Room fit-out allowances. */
  const roomSummary: { id: RoomId; label: string; count: number }[] = [];
  let roomAllowanceTotal = 0;
  for (const room of ROOM_DEFINITIONS) {
    const count = num(values.rooms[room.id] ?? "") ?? 0;
    roomSummary.push({ id: room.id, label: room.label, count });
    if (count <= 0) continue;
    const amount = r2(count * room.allowance);
    roomAllowanceTotal += amount;
    const category: CostCategory =
      room.id === "bathrooms"
        ? "Bathroom"
        : room.id === "kitchens"
          ? "Kitchen"
          : "Other requirements";
    lines.push({
      label: `${room.label} × ${count}`,
      category,
      detail: `${count} × ${formatINR(room.allowance)} fit-out allowance. ${room.note}`,
      amount,
    });
  }
  roomAllowanceTotal = r2(roomAllowanceTotal);

  /* 3. Building allowances: parking, staircase, lift, basement. */
  let buildingAllowanceTotal = 0;
  if (parking > 0) {
    const amount = r2(parking * PARKING_ALLOWANCE);
    buildingAllowanceTotal += amount;
    lines.push({
      label: `Parking × ${parking}`,
      category: "Civil / Structure",
      detail: `${parking} × ${formatINR(PARKING_ALLOWANCE)} per space (paving, shutter provision).`,
      amount,
    });
  }
  if (values.staircase) {
    buildingAllowanceTotal += STAIRCASE_ALLOWANCE;
    lines.push({
      label: "Staircase",
      category: "Civil / Structure",
      detail: `Flat allowance of ${formatINR(STAIRCASE_ALLOWANCE)} for steps, railing and finishing.`,
      amount: STAIRCASE_ALLOWANCE,
    });
  }
  if (values.lift) {
    buildingAllowanceTotal += LIFT_ALLOWANCE;
    lines.push({
      label: "Lift",
      category: "Other requirements",
      detail: `Flat allowance of ${formatINR(LIFT_ALLOWANCE)} for a small residential lift with shaft work.`,
      amount: LIFT_ALLOWANCE,
    });
  }
  if (values.basement && plotArea !== null && costPerSqft > 0) {
    const amount = r2(
      plotArea * BASEMENT_COVERAGE * costPerSqft * BASEMENT_RATE_FACTOR,
    );
    buildingAllowanceTotal += amount;
    lines.push({
      label: "Basement",
      category: "Foundation",
      detail: `Plot Area ${formatNumber(plotArea)} × ${BASEMENT_COVERAGE} coverage × ${formatINR(costPerSqft)} × ${BASEMENT_RATE_FACTOR}.`,
      amount,
    });
  }
  buildingAllowanceTotal = r2(buildingAllowanceTotal);

  /* 4. Extra features. */
  let featureTotal = 0;
  const featureLabels: string[] = [];
  for (const id of values.features) {
    const feature = FEATURE_BY_ID[id];
    if (!feature) continue;
    featureLabels.push(feature.label);
    const amount =
      feature.mode === "perSqft"
        ? r2(builtUpArea * feature.value)
        : feature.value;
    if (amount <= 0) continue;
    featureTotal += amount;
    lines.push({
      label: feature.label,
      category: feature.category,
      detail:
        feature.mode === "perSqft"
          ? `${formatNumber(builtUpArea)} sq.ft × ${formatINR(feature.value)} per sq.ft. ${feature.note}`
          : `Flat allowance of ${formatINR(feature.value)}. ${feature.note}`,
      amount,
    });
  }
  featureTotal = r2(featureTotal);

  const totalCost = r2(lines.reduce((sum, l) => sum + l.amount, 0));

  /* Categories. */
  const map = new Map<CostCategory, number>();
  for (const line of lines) {
    map.set(line.category, (map.get(line.category) ?? 0) + line.amount);
  }
  const categories: CategoryTotal[] = [...map.entries()]
    .map(([category, amount]) => ({
      category,
      amount: r2(amount),
      percent: totalCost > 0 ? r2((amount / totalCost) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  /* Budget. */
  let budgetDifference: number | null = null;
  let budgetPercent: number | null = null;
  let budgetStatus: BudgetStatus = "none";
  let budgetStatusLabel = "No budget entered";
  if (budget !== null) {
    budgetDifference = r2(budget - totalCost);
    budgetPercent = budget > 0 ? r2((budgetDifference / budget) * 100) : 0;
    if (budgetDifference === 0) {
      budgetStatus = "within";
      budgetStatusLabel = "Exactly on your planned budget";
    } else if (budgetDifference > 0) {
      budgetStatus = "below";
      budgetStatusLabel = "Within your planned budget";
    } else {
      budgetStatus = "above";
      budgetStatusLabel = "Your current plan exceeds the planned budget";
    }
  }

  /* Material summary — a materials-eye view of the same built-up area.
     It is shown for reference and is NOT added to the total above. */
  const materials: MaterialSummaryRow[] = MATERIAL_IDS.map((materialId) => {
    const material = MATERIAL_BY_ID[materialId];
    const q = resolveQuantity(
      materialId,
      builtUpArea,
      context.manualQuantities[materialId] ?? null,
    );
    const rate = resolveRate(materialId, values.locationId, context.customRates);
    const cost =
      q.quantity !== null && q.quantity > 0 && rate.rate !== null && rate.rate > 0
        ? r2(q.quantity * rate.rate)
        : null;
    return {
      materialId,
      label: material.label,
      unit: material.unit,
      quantity: q.quantity,
      quantitySource: q.source,
      quantitySourceLabel: q.sourceLabel,
      rate: rate.rate,
      rateSourceLabel: rate.sourceLabel,
      rateSourceDetail: rate.sourceDetail,
      cost,
      message: rate.message,
    };
  });

  /* Insights — rule-based, derived only from what was actually entered. */
  const insights = buildInsights({
    values,
    totalCost,
    budget,
    budgetDifference,
    categories,
    builtUpArea,
    floors,
    parking,
    quality,
    featureTotal,
    roomSummary,
    costPerSqft,
  });

  /* Audit. */
  const audit: HouseAuditStep[] = [];
  if (plotArea !== null) {
    audit.push({
      input: `Plot ${formatNumber(num(values.plotLength) ?? 0)} ft × ${formatNumber(num(values.plotWidth) ?? 0)} ft`,
      calculation: "Plot Area = Length × Width",
      result: `${formatNumber(plotArea)} sq.ft`,
    });
  }
  audit.push({
    input:
      values.builtUpMode === "estimate"
        ? "Built-up area — estimated from plot and floors, then editable"
        : "Built-up area — entered by you",
    calculation:
      values.builtUpMode === "estimate"
        ? `Plot Area × ${PLOT_COVERAGE_FACTOR} × floors`
        : "Used exactly as entered",
    result: `${formatNumber(builtUpArea)} sq.ft`,
  });
  audit.push({
    input: `Built-up area ${formatNumber(builtUpArea)} sq.ft, your rate ${formatINR(costPerSqft)} per sq.ft`,
    calculation: "Base construction cost = Built-up Area × your cost per sq.ft",
    result: formatINR(baseCost),
  });
  audit.push({
    input: `Construction quality = ${qualityLabel}`,
    calculation: `Finish factor ${finishFactor} applied only to ${QUALITY_ADJUSTED_CATEGORIES.join(", ")}`,
    result: qualityAdjustment === 0 ? "No adjustment" : formatINR(qualityAdjustment),
  });
  audit.push({
    input: `Rooms entered: ${roomSummary
      .filter((r) => r.count > 0)
      .map((r) => `${r.label} ${r.count}`)
      .join(", ") || "none"}`,
    calculation: "Each room type × its published fit-out allowance",
    result: formatINR(roomAllowanceTotal),
  });
  audit.push({
    input: `Parking ${parking}, staircase ${values.staircase ? "yes" : "no"}, lift ${values.lift ? "yes" : "no"}, basement ${values.basement ? "yes" : "no"}`,
    calculation: "Building allowances, each shown as its own line",
    result: formatINR(buildingAllowanceTotal),
  });
  audit.push({
    input: `Extra features: ${featureLabels.join(", ") || "none selected"}`,
    calculation: "Per sq.ft features × built-up area; flat features as published",
    result: formatINR(featureTotal),
  });
  audit.push({
    input: `${lines.length} cost lines`,
    calculation:
      "Total = base shell + quality adjustment + room allowances + building allowances + features",
    result: formatINR(totalCost),
  });
  if (budget !== null && budgetDifference !== null) {
    audit.push({
      input: `Budget ${formatINR(budget)}`,
      calculation: "Difference = Budget − Estimated cost",
      result: `${formatINR(budgetDifference)} (${budgetStatusLabel})`,
    });
  }

  return {
    method: "house",
    plan: values,
    summary: {
      plotArea,
      builtUpArea,
      builtUpWasEstimated: values.builtUpMode === "estimate",
      floors,
      basement: values.basement,
      staircase: values.staircase,
      lift: values.lift,
      parking,
      rooms: roomSummary,
      locationLabel,
      qualityLabel,
      quality,
      costPerSqft,
      budget,
      featureLabels,
    },
    baseCost,
    qualityAdjustment,
    roomAllowanceTotal,
    buildingAllowanceTotal,
    featureTotal,
    totalCost,
    effectiveCostPerSqft: builtUpArea > 0 ? r2(totalCost / builtUpArea) : 0,
    rangeLow: r2(totalCost * (1 - COST_RANGE_SPREAD)),
    rangeHigh: r2(totalCost * (1 + COST_RANGE_SPREAD)),
    lines,
    categories,
    budgetDifference,
    budgetPercent,
    budgetStatus,
    budgetStatusLabel,
    materials,
    insights,
    audit,
    calculatedAt: Date.now(),
  };
}

/* ------------------------------------------------------------------ */
/* Rule-based insights                                                 */
/* ------------------------------------------------------------------ */

function buildInsights(input: {
  values: HousePlanValues;
  totalCost: number;
  budget: number | null;
  budgetDifference: number | null;
  categories: CategoryTotal[];
  builtUpArea: number;
  floors: number;
  parking: number;
  quality: QualityTier;
  featureTotal: number;
  roomSummary: { id: RoomId; label: string; count: number }[];
  costPerSqft: number;
}): HouseInsight[] {
  const insights: HouseInsight[] = [];
  const {
    totalCost,
    budget,
    budgetDifference,
    categories,
    builtUpArea,
    quality,
    featureTotal,
    roomSummary,
    values,
  } = input;

  const rooms = (id: RoomId) => roomSummary.find((r) => r.id === id)?.count ?? 0;

  if (budget !== null && budgetDifference !== null && budgetDifference < 0) {
    const over = Math.abs(budgetDifference);
    insights.push({
      title: "Your plan is over budget",
      body: `The estimate exceeds your budget by ${formatINR(over)}. Reducing built-up area by about ${formatNumber(
        input.costPerSqft > 0 ? Math.ceil(over / input.costPerSqft) : 0,
        0,
      )} sq.ft, or deferring some selected features, would close most of the gap.`,
      tone: "warning",
    });
  } else if (budget !== null && budgetDifference !== null) {
    insights.push({
      title: "You have headroom",
      body: `The estimate is ${formatINR(budgetDifference)} under your budget. That headroom is a sensible contingency for site conditions and approvals rather than extra scope.`,
      tone: "positive",
    });
  } else {
    insights.push({
      title: "No budget entered",
      body: "Add a total budget in the planner and this section will compare your plan against it.",
      tone: "info",
    });
  }

  const top = categories[0];
  if (top && totalCost > 0) {
    insights.push({
      title: `${top.category} is your largest cost`,
      body: `${top.category} accounts for ${formatNumber(top.percent)}% of the estimate (${formatINR(top.amount)}). Getting competitive quotations for this head alone gives you the biggest single saving.`,
      tone: "info",
    });
  }

  if (featureTotal > 0 && totalCost > 0) {
    const share = (featureTotal / totalCost) * 100;
    insights.push({
      title: "Selected extra features",
      body: `Your chosen features add ${formatINR(featureTotal)}, about ${formatNumber(share)}% of the estimate. ${
        share > 20
          ? "That is a significant share — consider phasing some of them after handover."
          : "That is a reasonable share of the overall plan."
      }`,
      tone: share > 20 ? "warning" : "positive",
    });
  }

  if (quality === "premium") {
    insights.push({
      title: "Premium finishes chosen",
      body: "Premium quality raises the flooring, painting and joinery heads. If cost matters more than finish, Standard keeps the same structure with lower finishing spend.",
      tone: "info",
    });
  } else if (quality === "basic") {
    insights.push({
      title: "Basic finishes chosen",
      body: "Basic keeps finishing spend down. Upgrading only the bathrooms and kitchen usually gives the most visible improvement for the least money.",
      tone: "info",
    });
  }

  const bedrooms = rooms("bedrooms");
  const bathrooms = rooms("bathrooms");
  if (bedrooms > 0 && bathrooms > bedrooms + 1) {
    insights.push({
      title: "Bathroom count looks high",
      body: `You have ${bathrooms} bathrooms for ${bedrooms} bedrooms. Each bathroom carries plumbing, waterproofing and fittings cost; trimming one saves roughly ${formatINR(35000)} of allowance plus its share of plumbing work.`,
      tone: "warning",
    });
  }

  if (builtUpArea > 0 && bedrooms > 0) {
    const perBedroom = builtUpArea / bedrooms;
    if (perBedroom < 350) {
      insights.push({
        title: "Rooms may be tight",
        body: `${formatNumber(builtUpArea)} sq.ft across ${bedrooms} bedrooms is about ${formatNumber(perBedroom)} sq.ft per bedroom including shared areas. Consider fewer, larger rooms.`,
        tone: "warning",
      });
    }
  }

  if (values.lift && input.floors <= 2) {
    insights.push({
      title: "Lift on a low-rise house",
      body: `A lift adds ${formatINR(650000)} on a ${input.floors}-floor house. It is worth keeping only for accessibility reasons.`,
      tone: "warning",
    });
  }

  insights.push({
    title: "Material alternatives worth pricing",
    body: "AAC blocks instead of clay bricks, vitrified tiles instead of natural stone, and flush doors instead of solid teak are the three swaps that most often reduce cost without affecting the structure.",
    tone: "info",
  });

  insights.push({
    title: "What this is based on",
    body: "These notes are generated from the values you entered and the calculated breakdown only. Nothing here comes from site inspection, drawings or supplier quotations.",
    tone: "info",
  });

  return insights;
}
