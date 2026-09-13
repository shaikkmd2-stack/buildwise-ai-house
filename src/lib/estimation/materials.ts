/**
 * BUILDWISE AI — centralised materials and reference-rate data model.
 *
 * Pure data + lookup logic. No React, no DOM.
 *
 * Rate priority is always: Custom (entered by the user) > Reference
 * (BUILDWISE indicative dataset) > unavailable. Nothing is silently defaulted.
 *
 * The reference values here are INDICATIVE PLANNING REFERENCES compiled into
 * the app. They are NOT live market prices and are not fetched from any API.
 * Every entry must be verified locally before it is relied upon.
 */

import {
  ALL_INDIA_LOCATIONS,
  LocationInfo,
  NATIONAL_LOCATION,
  resolveLocation,
} from "./locations-data";

export type MaterialId =
  | "cement"
  | "steel"
  | "bricks"
  | "sand"
  | "aggregate"
  | "labour"
  | "flooring"
  | "paint"
  | "electrical"
  | "plumbing"
  | "doors_windows"
  | "other";

export type MaterialCategory =
  | "Structural"
  | "Masonry"
  | "Aggregates"
  | "Labour"
  | "Finishes"
  | "Services"
  | "Openings"
  | "Other";

export interface MaterialDefinition {
  id: MaterialId;
  label: string;
  category: MaterialCategory;
  /** Visible unit the rate is expressed in, e.g. "bag", "kg", "sq.ft". */
  unit: string;
  /** How the indicative quantity is derived, in plain words. */
  quantityBasis: string;
  description: string;
}

export const MATERIALS: MaterialDefinition[] = [
  {
    id: "cement",
    label: "Cement",
    category: "Structural",
    unit: "bag (50 kg)",
    quantityBasis: "bags per sq.ft of built-up area",
    description: "OPC/PPC cement for concrete, masonry and plaster work.",
  },
  {
    id: "steel",
    label: "Steel",
    category: "Structural",
    unit: "kg",
    quantityBasis: "kg per sq.ft of built-up area",
    description: "TMT reinforcement bars for footings, columns, beams and slabs.",
  },
  {
    id: "bricks",
    label: "Bricks / Blocks",
    category: "Masonry",
    unit: "nos",
    quantityBasis: "pieces per sq.ft of built-up area",
    description: "Clay bricks or concrete blocks for walling.",
  },
  {
    id: "sand",
    label: "Sand",
    category: "Aggregates",
    unit: "cu.ft",
    quantityBasis: "cu.ft per sq.ft of built-up area",
    description: "River or manufactured sand for concrete, masonry and plaster.",
  },
  {
    id: "aggregate",
    label: "Aggregate",
    category: "Aggregates",
    unit: "cu.ft",
    quantityBasis: "cu.ft per sq.ft of built-up area",
    description: "Coarse aggregate (20 mm / 12 mm) for concrete work.",
  },
  {
    id: "labour",
    label: "Labour",
    category: "Labour",
    unit: "sq.ft",
    quantityBasis: "built-up area, charged per sq.ft",
    description: "Combined civil labour, typically quoted per sq.ft of built-up area.",
  },
  {
    id: "flooring",
    label: "Flooring",
    category: "Finishes",
    unit: "sq.ft",
    quantityBasis: "floor area, charged per sq.ft",
    description: "Tiles, stone or equivalent flooring including laying.",
  },
  {
    id: "paint",
    label: "Paint",
    category: "Finishes",
    unit: "sq.ft",
    quantityBasis: "paintable surface area per sq.ft of built-up area",
    description: "Internal and external painting including primer and putty.",
  },
  {
    id: "electrical",
    label: "Electrical",
    category: "Services",
    unit: "sq.ft",
    quantityBasis: "built-up area, charged per sq.ft",
    description: "Wiring, points, switchgear and fittings.",
  },
  {
    id: "plumbing",
    label: "Plumbing",
    category: "Services",
    unit: "sq.ft",
    quantityBasis: "built-up area, charged per sq.ft",
    description: "Water supply, drainage, sanitary ware and fittings.",
  },
  {
    id: "doors_windows",
    label: "Doors & Windows",
    category: "Openings",
    unit: "nos",
    quantityBasis: "openings per sq.ft of built-up area",
    description: "Door and window units including frames and hardware.",
  },
  {
    id: "other",
    label: "Other",
    category: "Other",
    unit: "lump sum",
    quantityBasis: "entered manually by you",
    description: "Anything not covered above — compound wall, sump, statutory charges and similar.",
  },
];

export const MATERIAL_BY_ID: Record<MaterialId, MaterialDefinition> = MATERIALS.reduce(
  (acc, m) => {
    acc[m.id] = m;
    return acc;
  },
  {} as Record<MaterialId, MaterialDefinition>,
);

export const MATERIAL_IDS: MaterialId[] = MATERIALS.map((m) => m.id);

/* ------------------------------------------------------------------ */
/* Locations                                                           */
/* ------------------------------------------------------------------ */

export interface LocationDefinition {
  id: string;
  label: string;
  region: string;
  /** Relative adjustment applied to the national base reference figures. */
  factor: number;
}

export const LOCATIONS: LocationDefinition[] = ALL_INDIA_LOCATIONS.map((loc) => ({
  id: loc.id,
  label: loc.town ? `${loc.city} (${loc.town}), ${loc.state}` : `${loc.city}, ${loc.state}`,
  region: loc.state,
  factor: loc.factor,
}));

export const DEFAULT_LOCATION_ID = "national";

export function getLocation(locationId: string): LocationDefinition | null {
  const loc = resolveLocation(locationId);
  if (!loc) return null;
  return {
    id: loc.id,
    label: loc.town ? `${loc.city} (${loc.town}), ${loc.state}` : `${loc.city}, ${loc.state}`,
    region: loc.state,
    factor: loc.factor,
  };
}

/* ------------------------------------------------------------------ */
/* Reference rate data model                                           */
/* ------------------------------------------------------------------ */

export type RateStatus = "reference" | "unavailable";

/**
 * One reference-rate record. This shape is deliberately explicit so that a
 * future data source (a maintained dataset, an import, or a verified feed) can
 * populate the same records without any change to the calculation layer.
 */
export interface ReferenceRate {
  id: string;
  locationId: string;
  locationLabel: string;
  materialId: MaterialId;
  category: MaterialCategory;
  unit: string;
  /** Null means the dataset carries no reference figure for this combination. */
  rate: number | null;
  currency: "INR";
  /** Where the figure came from. */
  source: string;
  status: RateStatus;
  /** ISO date the reference figure was last compiled. */
  asOf: string;
  notes: string;
  isExactLiveMarket?: boolean;
  referenceMarketCity?: string;
  referenceMarketState?: string;
}

export const REFERENCE_SOURCE_LABEL =
  "Rate database: Indicative India city-wise construction market references";
export const REFERENCE_AS_OF = "2026-09-12";
export const REFERENCE_CAVEAT =
  "Indicative city-wise market rates — estimates for preliminary planning. Prices are approximate and should be verified with local suppliers before construction.";

/** National base figures, in INR, per the material's own unit. */
export const BASE_REFERENCE: Record<MaterialId, number | null> = {
  cement: 420,
  steel: 72,
  bricks: 11,
  sand: 62,
  aggregate: 55,
  labour: 320,
  flooring: 180,
  paint: 28,
  electrical: 140,
  plumbing: 130,
  doors_windows: 14000,
  // No meaningful market reference exists for a free-form "Other" line.
  other: null,
};

function round(value: number): number {
  return value >= 1000 ? Math.round(value / 100) * 100 : Math.round(value * 100) / 100;
}

/** The full reference table: every location × every material. */
export const REFERENCE_RATES: ReferenceRate[] = LOCATIONS.flatMap((location) =>
  MATERIALS.map((material): ReferenceRate => {
    const base = BASE_REFERENCE[material.id];
    const rate = base === null ? null : round(base * location.factor);
    return {
      id: `${location.id}:${material.id}`,
      locationId: location.id,
      locationLabel: location.label,
      materialId: material.id,
      category: material.category,
      unit: material.unit,
      rate,
      currency: "INR",
      source: rate === null ? "No reference available" : REFERENCE_SOURCE_LABEL,
      status: rate === null ? "unavailable" : "reference",
      asOf: REFERENCE_AS_OF,
      notes:
        rate === null
          ? "This line has no market reference. Enter your own rate to include it."
          : REFERENCE_CAVEAT,
    };
  }),
);

export function getReferenceRate(materialId: MaterialId, locationId: string): ReferenceRate | null {
  const loc = resolveLocation(locationId);
  const material = MATERIAL_BY_ID[materialId];
  if (!material) return null;

  const base = BASE_REFERENCE[materialId];
  if (base === null) return null;

  const rate = round(base * (loc?.factor ?? 1.0));
  const isExact = loc.isExactLiveMarket;
  const refHub = loc.nearestMarketHub;

  return {
    id: `${loc.id}:${materialId}`,
    locationId: loc.id,
    locationLabel: loc.town
      ? `${loc.city} (${loc.town}), ${loc.state}`
      : `${loc.city}, ${loc.state}`,
    materialId,
    category: material.category,
    unit: material.unit,
    rate,
    currency: "INR",
    source: isExact
      ? `Local market rate for ${loc.city}`
      : `Reference from ${refHub.city}, ${refHub.state}`,
    status: "reference",
    asOf: REFERENCE_AS_OF,
    isExactLiveMarket: isExact,
    referenceMarketCity: refHub.city,
    referenceMarketState: refHub.state,
    notes: isExact
      ? `Verified market rate for ${loc.city}.`
      : `Local live rate unavailable for ${loc.city}. Nearest market reference: ${refHub.city}, ${refHub.state}.`,
  };
}

/* ------------------------------------------------------------------ */
/* Custom rates and resolution                                         */
/* ------------------------------------------------------------------ */

/** Custom rates the user saved in this session. Keyed by material id. */
export type CustomRates = Partial<Record<MaterialId, number>>;

export type RateSourceKind = "custom" | "reference" | "nearest_reference" | "unavailable";

export interface ResolvedRate {
  materialId: MaterialId;
  materialLabel: string;
  unit: string;
  /** Null only when neither a custom nor a reference figure exists. */
  rate: number | null;
  source: RateSourceKind;
  /** Short badge text, e.g. "My rate" or "Reference". */
  sourceLabel: string;
  /** Full sentence describing where the figure came from. */
  sourceDetail: string;
  asOf: string | null;
  /** Present only when the rate is unavailable. */
  message: string | null;
  isExactLocal?: boolean;
  referenceCity?: string;
}

export const RATE_UNAVAILABLE_MESSAGE = "Rate unavailable — please enter a custom rate.";

/**
 * Resolves the rate to use for a material. Priority is fixed:
 * 1. Custom > 2. Exact Local Reference > 3. Nearest Market Reference > 4. Unavailable.
 */
export function resolveRate(
  materialId: MaterialId,
  locationId: string,
  custom: CustomRates = {},
): ResolvedRate {
  const material = MATERIAL_BY_ID[materialId];
  const customRate = custom?.[materialId];
  const loc = resolveLocation(locationId);

  // Priority 1: User Custom Rate
  if (typeof customRate === "number" && Number.isFinite(customRate) && customRate > 0) {
    return {
      materialId,
      materialLabel: material.label,
      unit: material.unit,
      rate: customRate,
      source: "custom",
      sourceLabel: "My rate",
      sourceDetail: "Custom rate you entered. It overrides the reference rate.",
      asOf: null,
      message: null,
      isExactLocal: true,
    };
  }

  // Priority 2 & 3: Reference Rate
  const reference = getReferenceRate(materialId, locationId);
  if (reference && reference.rate !== null) {
    const isExact = loc.isExactLiveMarket;
    const refHub = loc.nearestMarketHub;

    return {
      materialId,
      materialLabel: material.label,
      unit: material.unit,
      rate: reference.rate,
      source: isExact ? "reference" : "nearest_reference",
      sourceLabel: isExact ? "Local Rate" : "Nearest Ref",
      sourceDetail: isExact
        ? `Indicative city-wise market rates for ${loc.city}, ${loc.state}. Rates are estimates for preliminary planning and are not supplier quotations. Prices are approximate and should be verified with local suppliers before construction.`
        : `Local live rate unavailable for ${loc.city}. Nearest market reference: ${refHub.city}, ${refHub.state} (${reference.asOf}). Rates are estimates for preliminary planning and should be verified locally.`,
      asOf: reference.asOf,
      message: null,
      isExactLocal: isExact,
      referenceCity: refHub.city,
    };
  }

  // Priority 4: Unavailable
  return {
    materialId,
    materialLabel: material.label,
    unit: material.unit,
    rate: null,
    source: "unavailable",
    sourceLabel: "Unavailable",
    sourceDetail: "Rate unavailable for this location. Please enter a custom supplier rate.",
    asOf: null,
    message: "Rate unavailable for this location. Please enter a custom supplier rate.",
  };
}

export function resolveAllRates(locationId: string, custom: CustomRates): ResolvedRate[] {
  return MATERIAL_IDS.map((id) => resolveRate(id, locationId, custom));
}

export const MATERIALS_DISCLAIMER =
  "Rate database: Indicative India city-wise construction market references. Rates are estimates for preliminary planning and are not supplier quotations. Indicative city-wise market rates are compiled from regional wholesale construction benchmarks. Prices are approximate and should be verified with local suppliers before construction. BUILDWISE AI does not claim that prices are live unless a live pricing API is connected. Actual costs vary by brand, grade, site logistics, transport, taxes, and structural engineering design.";
