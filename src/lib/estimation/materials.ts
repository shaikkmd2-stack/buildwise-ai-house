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
    description:
      "Anything not covered above — compound wall, sump, statutory charges and similar.",
  },
];

export const MATERIAL_BY_ID: Record<MaterialId, MaterialDefinition> =
  MATERIALS.reduce(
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

export const LOCATIONS: LocationDefinition[] = [
  { id: "national", label: "National average (India)", region: "India", factor: 1 },
  { id: "hyderabad", label: "Hyderabad", region: "Telangana", factor: 0.98 },
  { id: "bengaluru", label: "Bengaluru", region: "Karnataka", factor: 1.06 },
  { id: "chennai", label: "Chennai", region: "Tamil Nadu", factor: 1.02 },
  { id: "mumbai", label: "Mumbai", region: "Maharashtra", factor: 1.18 },
  { id: "pune", label: "Pune", region: "Maharashtra", factor: 1.08 },
  { id: "delhi_ncr", label: "Delhi NCR", region: "North India", factor: 1.1 },
  { id: "kolkata", label: "Kolkata", region: "West Bengal", factor: 0.97 },
  { id: "ahmedabad", label: "Ahmedabad", region: "Gujarat", factor: 0.95 },
];

export const DEFAULT_LOCATION_ID = "national";

export function getLocation(locationId: string): LocationDefinition | null {
  return LOCATIONS.find((l) => l.id === locationId) ?? null;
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
}

export const REFERENCE_SOURCE_LABEL = "BUILDWISE indicative reference dataset";
export const REFERENCE_AS_OF = "2026-01-15";
export const REFERENCE_CAVEAT =
  "Reference rate — not a live market price. Verify locally before use.";

/** National base figures, in INR, per the material's own unit. */
const BASE_REFERENCE: Record<MaterialId, number | null> = {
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
  return value >= 1000
    ? Math.round(value / 100) * 100
    : Math.round(value * 100) / 100;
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

export function getReferenceRate(
  materialId: MaterialId,
  locationId: string,
): ReferenceRate | null {
  return (
    REFERENCE_RATES.find(
      (r) => r.materialId === materialId && r.locationId === locationId,
    ) ?? null
  );
}

/* ------------------------------------------------------------------ */
/* Custom rates and resolution                                         */
/* ------------------------------------------------------------------ */

/** Custom rates the user saved in this session. Keyed by material id. */
export type CustomRates = Partial<Record<MaterialId, number>>;

export type RateSourceKind = "custom" | "reference" | "unavailable";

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
}

export const RATE_UNAVAILABLE_MESSAGE = "Rate unavailable — please enter a rate.";

/**
 * Resolves the rate to use for a material. Priority is fixed:
 * Custom > Reference > unavailable.
 */
export function resolveRate(
  materialId: MaterialId,
  locationId: string,
  custom: CustomRates,
): ResolvedRate {
  const material = MATERIAL_BY_ID[materialId];
  const customRate = custom[materialId];
  const location = getLocation(locationId);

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
    };
  }

  const reference = getReferenceRate(materialId, locationId);
  if (reference && reference.rate !== null) {
    return {
      materialId,
      materialLabel: material.label,
      unit: material.unit,
      rate: reference.rate,
      source: "reference",
      sourceLabel: "Reference",
      sourceDetail: `${REFERENCE_SOURCE_LABEL} for ${location?.label ?? reference.locationLabel}, compiled ${reference.asOf}. ${REFERENCE_CAVEAT}`,
      asOf: reference.asOf,
      message: null,
    };
  }

  return {
    materialId,
    materialLabel: material.label,
    unit: material.unit,
    rate: null,
    source: "unavailable",
    sourceLabel: "Unavailable",
    sourceDetail: RATE_UNAVAILABLE_MESSAGE,
    asOf: null,
    message: RATE_UNAVAILABLE_MESSAGE,
  };
}

export function resolveAllRates(
  locationId: string,
  custom: CustomRates,
): ResolvedRate[] {
  return MATERIAL_IDS.map((id) => resolveRate(id, locationId, custom));
}

export const MATERIALS_DISCLAIMER =
  "Material rates and quantities shown here are indicative planning references only. They are not live market prices, not a supplier quotation, and not a bill of quantities. Actual prices vary by location, brand, grade, order size, transport, taxes and market movement, and actual quantities vary with your structural design. Verify every rate with local suppliers and have all quantities confirmed by a qualified engineer or quantity surveyor before making any purchase or construction commitment.";
