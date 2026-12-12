/**
 * BUILDWISE AI — estimated material quantities for the results page.
 *
 * Pure logic, no React. Every figure is recomputed from the current project
 * values each time this is called; nothing is fixed or cached.
 *
 * Each material is expressed in the unit it is actually bought or measured in
 * (bags, MT, nos, cu.ft, litres, metres, worker-days). Only genuinely
 * area-measured work — flooring — is shown in sq.ft.
 *
 * These are planning estimates, not structural engineering quantities.
 */

import { formatNumber } from "./calculator";
import type { QualityTier } from "./calculator";

export interface QuantityInputs {
  builtUpArea: number;
  quality: QualityTier | "";
  /** Plot area, used only to infer a plausible floor count when available. */
  plotArea: number | null;
  floors?: number;
  bedrooms?: number;
  bathrooms?: number;
  rooms?: number;
}

export interface QuantityRow {
  id: string;
  label: string;
  /** Prominent figure, already formatted. */
  value: string;
  /** Unit shown right beside the figure. */
  unit: string;
  /** Optional secondary figure, e.g. the same steel figure in kg. */
  secondary?: string;
  /** Short breakdown lines shown under the row. */
  breakdown?: string[];
  basis: string;
}

export interface QuantityProfile {
  floors: number;
  bedrooms: number;
  bathrooms: number;
  rooms: number;
  qualityLabel: string;
  derived: boolean;
}

export const QUANTITIES_NOTE =
  "Quantities are approximate and may vary based on structural design, soil conditions, architectural design, material specifications and site conditions.";

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function n(value: number, digits = 0): string {
  return formatNumber(Math.round(value * 10 ** digits) / 10 ** digits, digits);
}

/**
 * Derives a plausible house configuration from the values the calculator has.
 * Everything derived is disclosed to the user rather than presented as fact.
 */
export function buildProfile(inputs: QuantityInputs): QuantityProfile {
  const area = Math.max(inputs.builtUpArea, 0);
  const footprint = inputs.plotArea && inputs.plotArea > 0 ? inputs.plotArea * 0.6 : null;
  const floors = inputs.floors ?? (footprint ? clamp(Math.round(area / footprint), 1, 4) : 1);
  const bedrooms = inputs.bedrooms ?? clamp(Math.round(area / 450), 1, 6);
  const bathrooms = inputs.bathrooms ?? clamp(Math.round(bedrooms * 0.9), 1, 6);
  // bedrooms + bathrooms + kitchen + living + dining + utility
  const rooms = inputs.rooms ?? bedrooms + bathrooms + 4;
  const quality = (inputs.quality || "standard") as QualityTier;
  return {
    floors,
    bedrooms,
    bathrooms,
    rooms,
    qualityLabel: quality.charAt(0).toUpperCase() + quality.slice(1),
    derived: !(inputs.floors && inputs.bedrooms),
  };
}

const CEMENT_BAGS_PER_SQFT: Record<QualityTier, number> = {
  basic: 0.2,
  standard: 0.225,
  premium: 0.25,
  luxury: 0.28,
};

const STEEL_KG_PER_SQFT: Record<QualityTier, number> = {
  basic: 3.5,
  standard: 4,
  premium: 4.5,
  luxury: 5.2,
};

const LABOUR_DAYS_PER_SQFT: Record<QualityTier, number> = {
  basic: 0.85,
  standard: 0.95,
  premium: 1.15,
  luxury: 1.4,
};

const PAINT_COATS = 2;
/** Effective coverage per litre per coat, including primer and putty work. */
const PAINT_COVERAGE_SQFT_PER_LITRE = 10;
const PAINT_BUCKET_LITRES = 20;

/**
 * Estimated material quantities, computed from the current inputs.
 * Returns an empty list when there is no usable built-up area.
 */
export function estimateMaterialQuantities(inputs: QuantityInputs): {
  rows: QuantityRow[];
  profile: QuantityProfile;
} {
  const area = Math.max(inputs.builtUpArea, 0);
  const profile = buildProfile(inputs);
  if (area <= 0) return { rows: [], profile };

  const quality = (inputs.quality || "standard") as QualityTier;
  const { floors, bedrooms, bathrooms, rooms } = profile;
  const floorFactor = 1 + 0.02 * (floors - 1);

  /* Cement */
  const cementBags = area * CEMENT_BAGS_PER_SQFT[quality] * floorFactor;

  /* Steel */
  const steelKg = area * (STEEL_KG_PER_SQFT[quality] + 0.15 * (floors - 1));

  /* Bricks / blocks — from wall area, not a flat area multiple. */
  const wallAreaSqft = area * (1.2 + 0.02 * (floors - 1));
  const bricks = wallAreaSqft * 7; // 9" external / 4.5" internal mix

  /* Sand and aggregate — from concrete, masonry and plaster demand. */
  const concreteVolumeCuft = area * 0.5 * floorFactor;
  const plasterAreaSqft = wallAreaSqft * 2 + area;
  const sandCuft = concreteVolumeCuft * 0.45 + plasterAreaSqft * 0.09;
  const aggregateCuft = concreteVolumeCuft * 0.8;

  /* Flooring — genuine area work. */
  const flooringSqft = area;

  /* Paint */
  const paintableSqft = wallAreaSqft * 2 + area;
  const paintLitres = (paintableSqft * PAINT_COATS) / PAINT_COVERAGE_SQFT_PER_LITRE;
  const paintBuckets = Math.ceil(paintLitres / PAINT_BUCKET_LITRES);

  /* Electrical */
  const lightPoints = Math.round(area / 90) + rooms * 2;
  const fanPoints = bedrooms + 3;
  const sockets = Math.round(area / 120) + bathrooms + 4;
  const switches = Math.round((lightPoints + fanPoints) * 1.2);
  const boards = 1 + (floors > 2 ? 1 : 0);
  const mcbs = 8 + rooms;
  const wireMetres = area * 1.3 + rooms * 25;

  /* Plumbing */
  const supplyMetres = bathrooms * 60 + 30 + area * 0.04;
  const drainageMetres = bathrooms * 40 + area * 0.04;
  const plumbingMetres = supplyMetres + drainageMetres;
  const fixtures = bathrooms * 4 + 1;
  const floorDrains = bathrooms + 1;
  const tankLitres = Math.round(((bedrooms * 2 + 2) * 150 * 2) / 500) * 500;

  /* Doors and windows — from configuration. */
  const doors = 1 + 1 + bedrooms + bathrooms + 1 + (floors > 1 ? 1 : 0);
  const windows = Math.round(bedrooms * 1.5) + bathrooms + 3 + (floors > 1 ? 2 : 0);

  /* Labour */
  const workerDays = area * LABOUR_DAYS_PER_SQFT[quality] * floorFactor;
  const crew = clamp(Math.round(area / 250), 4, 20);
  const durationDays = Math.round(workerDays / crew);

  const rows: QuantityRow[] = [
    {
      id: "cement",
      label: "Cement",
      value: n(cementBags),
      unit: "bags (50 kg)",
      basis: `${CEMENT_BAGS_PER_SQFT[quality]} bags per sq.ft for ${profile.qualityLabel} quality × ${n(area)} sq.ft, adjusted for ${floors} floor(s).`,
    },
    {
      id: "steel",
      label: "Steel / TMT",
      value: n(steelKg / 1000, 2),
      unit: "MT",
      secondary: `${n(steelKg)} kg`,
      basis: `${STEEL_KG_PER_SQFT[quality]} kg per sq.ft for ${profile.qualityLabel} quality, plus 0.15 kg per sq.ft for each floor above the first.`,
    },
    {
      id: "bricks",
      label: "Bricks / Blocks",
      value: n(bricks),
      unit: "nos",
      basis: `Wall area of about ${n(wallAreaSqft)} sq.ft (about 1.2 × built-up area) at 7 nos per sq.ft for a 9" / 4.5" wall mix.`,
    },
    {
      id: "sand",
      label: "Sand",
      value: n(sandCuft),
      unit: "cu.ft",
      basis: `0.45 cu.ft per cu.ft of concrete (${n(concreteVolumeCuft)} cu.ft) plus 0.09 cu.ft per sq.ft of plaster and masonry surface.`,
    },
    {
      id: "aggregate",
      label: "Aggregate",
      value: n(aggregateCuft),
      unit: "cu.ft",
      basis: `0.8 cu.ft per cu.ft of concrete volume (${n(concreteVolumeCuft)} cu.ft of RCC).`,
    },
    {
      id: "flooring",
      label: "Flooring",
      value: n(flooringSqft),
      unit: "sq.ft",
      basis: "Equal to the total built-up area you entered; floors are not multiplied again.",
    },
    {
      id: "paint",
      label: "Paint",
      value: n(paintBuckets),
      unit: "buckets (20 L)",
      secondary: `${n(paintLitres)} litres`,
      basis: `${n(paintableSqft)} sq.ft of paintable surface × ${PAINT_COATS} coats ÷ ${PAINT_COVERAGE_SQFT_PER_LITRE} sq.ft per litre, rounded up to whole buckets.`,
    },
    {
      id: "electrical",
      label: "Electrical wiring",
      value: `≈ ${n(wireMetres)}`,
      unit: "metres",
      breakdown: [
        `Switches: ${n(switches)} nos`,
        `Sockets: ${n(sockets)} nos`,
        `Light points: ${n(lightPoints)} nos`,
        `Fan points: ${n(fanPoints)} nos`,
        `Distribution board: ${boards} nos`,
        `MCBs: ${mcbs} nos`,
      ],
      basis: `1.3 m of wire per sq.ft plus 25 m per room, for about ${rooms} rooms.`,
    },
    {
      id: "plumbing",
      label: "Plumbing pipes",
      value: `≈ ${n(plumbingMetres)}`,
      unit: "metres",
      breakdown: [
        `Water supply: ${n(supplyMetres)} m`,
        `Drainage / waste: ${n(drainageMetres)} m`,
        `Bathroom fixtures: ${fixtures} nos`,
        `Floor drains: ${floorDrains} nos`,
        `Water tank: ${n(tankLitres)} litres`,
      ],
      basis: `60 m supply and 40 m drainage per bathroom (${bathrooms} bathrooms), plus kitchen and distribution runs scaled to floor area.`,
    },
    {
      id: "doors_windows",
      label: "Doors & Windows",
      value: `${doors} doors`,
      unit: `· ${windows} windows (nos)`,
      basis: `Main door, one door per bedroom (${bedrooms}) and bathroom (${bathrooms}), kitchen and utility doors; windows from room count and floors.`,
    },
    {
      id: "labour",
      label: "Labour",
      value: `≈ ${n(workerDays)}`,
      unit: "worker-days",
      breakdown: [
        `Estimated workforce: ${crew} workers`,
        `Estimated duration: ${n(durationDays)} days`,
      ],
      basis: `${LABOUR_DAYS_PER_SQFT[quality]} worker-days per sq.ft for ${profile.qualityLabel} quality, adjusted for ${floors} floor(s).`,
    },
    {
      id: "other",
      label: "Other materials",
      value: "Based on selected specifications",
      unit: "",
      basis:
        "Anything outside the list above — compound wall, sump, statutory charges and similar.",
    },
  ];

  return { rows, profile };
}
