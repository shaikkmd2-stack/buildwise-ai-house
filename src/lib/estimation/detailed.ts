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

import { formatINR, formatNumber, type BudgetStatus, type QualityTier } from "./calculator";
import { compute26CategoriesEstimate, type StructuredEstimateResult } from "./construction-engine";
import { type ProjectTimeline } from "./timeline";
import { type HousePlanSnapshot, getFloorName } from "./house-plan";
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
  floors?: number;
  builtUpAreaPerFloor?: number;
  totalBuiltUpArea?: number;
  builtUpArea: number;
  builtUpAreaWasEstimated: boolean;
  quality: QualityTier | "";
  qualityLabel: string;
  locationId: string;
  locationLabel: string;
  targetBudget: number | null;
  planSnapshot?: HousePlanSnapshot | null;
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

export interface FloorCostBreakdown {
  floorIndex: number;
  name: string;
  builtUpArea: number;
  roomsDescription: string;
  civilCost: number;
  finishingCost: number;
  featuresCost: number;
  subtotal: number;
}

export interface SharedInfrastructureCost {
  name: string;
  description: string;
  cost: number;
}

export interface FeatureCostItem {
  id: string;
  label: string;
  category: "stairs" | "lift" | "parking" | "exterior" | "utility" | "finishing";
  quantity: number;
  unit: string;
  unitRate: number;
  totalCost: number;
  formula: string;
  rateSource: string;
}

export interface CostCategorySummary {
  id: string;
  label: string;
  cost: number;
  percent: number;
  basis: string;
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
  materialCost: number;
  featureCost: number;
  externalWorksCost: number;
  contingencyCost: number;
  totalCost: number;
  costPerSqft: number | null;
  effectiveCostPerSqft: number;
  floors: number;
  builtUpAreaPerFloor: number;
  totalBuiltUpArea: number;
  floorBreakdown: FloorCostBreakdown[];
  sharedWorks: SharedInfrastructureCost[];
  featureBreakdown: FeatureCostItem[];
  summaryCategories: CostCategorySummary[];
  stats: DetailedStats;
  budgetDifference: number | null;
  budgetStatus: BudgetStatus;
  budgetStatusLabel: string;
  audit: DetailedAuditStep[];
  assumptions: string[];
  calculatedAt: number;
  structuredResult?: StructuredEstimateResult;
  timeline?: ProjectTimeline;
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

function checkFeature(features: unknown, id: string): boolean {
  if (!features || !Array.isArray(features)) return false;
  return features.some((f) =>
    typeof f === "string" ? f === id : (f as { id?: string })?.id === id,
  );
}

function getRoomNumber(rooms: unknown, id: string): number {
  if (!rooms) return 0;
  if (Array.isArray(rooms)) {
    const found = rooms.find((r) => (r as { id?: string })?.id === id);
    return Number((found as { count?: unknown })?.count) || 0;
  }
  if (typeof rooms === "object") {
    const val = (rooms as Record<string, unknown>)[id];
    return Number(val) || 0;
  }
  return 0;
}

/** Recomputes the entire detailed estimate from the values supplied. */
export function computeDetailedEstimate(input: DetailedInput): DetailedResult {
  const { project, locationId, customRates, manualQuantities = {} } = input;
  const plan = project.planSnapshot;

  const floors = Math.max(1, project.floors ?? plan?.floors ?? 1);
  const builtUpAreaPerFloor =
    project.builtUpAreaPerFloor ??
    (project.builtUpArea > 0
      ? floors > 1 && project.builtUpArea > 2000
        ? Math.round(project.builtUpArea / floors)
        : project.builtUpArea
      : (project.plotArea ?? 1000));
  const totalBuiltUpArea = project.totalBuiltUpArea ?? builtUpAreaPerFloor * floors;

  // Use totalBuiltUpArea for all quantity calculations that scale with area
  const components: CostComponent[] = MATERIAL_IDS.map((materialId) => {
    const material = MATERIAL_BY_ID[materialId];
    const quantity = resolveQuantity(
      materialId,
      totalBuiltUpArea,
      manualQuantities[materialId] ?? null,
    );
    const rate = resolveRate(materialId, locationId, customRates);

    const hasQuantity = quantity.quantity !== null && quantity.quantity > 0;
    const hasRate = rate.rate !== null && rate.rate > 0;
    const included = hasQuantity && hasRate;
    const cost = included ? round2(quantity.quantity! * rate.rate!) : null;

    let exclusionReason: string | null = null;
    if (!hasRate && !hasQuantity) {
      exclusionReason = "No quantity and no rate available. Enter both to include this line.";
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
  const materialCost = round2(includedComponents.reduce((sum, c) => sum + (c.cost ?? 0), 0));

  /* --------------------------- feature costing --------------------------- */

  const featureBreakdown: FeatureCostItem[] = [];

  // 1. Staircase (Engineered Steps or Standard Flights)
  const stepsRequired = plan?.staircaseStepsRequired ? Number(plan.staircaseStepsRequired) : 0;
  const internalStairs =
    plan?.internalStaircaseCount !== undefined
      ? plan.internalStaircaseCount
      : floors > 1
        ? floors - 1
        : 0;

  if (stepsRequired > 0) {
    const unitRate = 3800; // ₹3,800 per completed step (RCC waist slab, granite tread & riser, SS railing)
    const total = stepsRequired * unitRate;
    featureBreakdown.push({
      id: "staircaseSteps",
      label: "Engineered RCC Staircase",
      category: "stairs",
      quantity: stepsRequired,
      unit: "steps",
      unitRate,
      totalCost: total,
      formula: `${stepsRequired} steps × ${formatINR(unitRate)} = ${formatINR(total)}`,
      rateSource: "RCC waist slab, granite steps & SS 304 safety railing benchmark",
    });
  } else if (internalStairs > 0) {
    const unitRate = 70000;
    const total = internalStairs * unitRate;
    featureBreakdown.push({
      id: "internalStaircase",
      label: "Internal RCC Staircase",
      category: "stairs",
      quantity: internalStairs,
      unit: "flight(s)",
      unitRate,
      totalCost: total,
      formula: `${internalStairs} flight(s) × ${formatINR(unitRate)} = ${formatINR(total)}`,
      rateSource: "Standard RCC waist slab, granite steps & SS 304 railing benchmark",
    });
  }

  // 2. External Staircase
  const externalStairs = plan?.externalStaircaseCount ?? 0;
  if (externalStairs > 0) {
    const unitRate = 55000;
    const total = externalStairs * unitRate;
    featureBreakdown.push({
      id: "externalStaircase",
      label: "External Access Staircase",
      category: "stairs",
      quantity: externalStairs,
      unit: "flight(s)",
      unitRate,
      totalCost: total,
      formula: `${externalStairs} flight(s) × ${formatINR(unitRate)} = ${formatINR(total)}`,
      rateSource: "External RCC/MS staircase with anti-skid finish",
    });
  }

  // 3. Residential Lift
  const liftCount = plan?.liftCount ?? (plan?.lift ? 1 : 0);
  if (liftCount > 0) {
    const unitRate = 550000;
    const total = liftCount * unitRate;
    featureBreakdown.push({
      id: "lift",
      label: "Residential Passenger Elevator",
      category: "lift",
      quantity: liftCount,
      unit: "unit",
      unitRate,
      totalCost: total,
      formula: `${liftCount} unit × ${formatINR(unitRate)} = ${formatINR(total)}`,
      rateSource: "3-4 passenger gearless traction/hydraulic lift with civil shaft",
    });
  }

  // 4. Covered Parking
  const parkingSpaces = plan?.parkingSpaces ?? 0;
  if (parkingSpaces > 0) {
    const unitRate = 45000;
    const total = parkingSpaces * unitRate;
    featureBreakdown.push({
      id: "parking",
      label: "Covered Car Parking Bay",
      category: "parking",
      quantity: parkingSpaces,
      unit: "bay(s)",
      unitRate,
      totalCost: total,
      formula: `${parkingSpaces} bay(s) × ${formatINR(unitRate)} = ${formatINR(total)}`,
      rateSource: "Heavy-duty paving, cantilever RCC/MS structure",
    });
  }

  // 5. Balconies
  const balconiesCount = plan?.balconiesCount ?? 0;
  if (balconiesCount > 0) {
    const unitRate = 50000;
    const total = balconiesCount * unitRate;
    featureBreakdown.push({
      id: "balcony",
      label: "Balconies & Sit-outs",
      category: "exterior",
      quantity: balconiesCount,
      unit: "balcony",
      unitRate,
      totalCost: total,
      formula: `${balconiesCount} unit(s) × ${formatINR(unitRate)} = ${formatINR(total)}`,
      rateSource: "Waterproof barrier, non-skid tiles & toughened glass/SS railing",
    });
  }

  // 6. Modular Kitchen
  const kitchenCount =
    getRoomNumber(plan?.rooms, "kitchens") ||
    (checkFeature(plan?.features, "modularKitchen") ? 1 : 0);
  if (kitchenCount > 0 && checkFeature(plan?.features, "modularKitchen")) {
    const unitRate = 150000;
    const total = kitchenCount * unitRate;
    featureBreakdown.push({
      id: "modularKitchen",
      label: "Modular Kitchen Cabinetry",
      category: "utility",
      quantity: kitchenCount,
      unit: "kitchen",
      unitRate,
      totalCost: total,
      formula: `${kitchenCount} kitchen × ${formatINR(unitRate)} = ${formatINR(total)}`,
      rateSource: "Marine plywood carcass, soft-close hardware & quartz counter",
    });
  }

  // 7. False Ceiling
  if (checkFeature(plan?.features, "falseCeiling")) {
    const unitRate = 110;
    const total = round2(totalBuiltUpArea * unitRate);
    featureBreakdown.push({
      id: "falseCeiling",
      label: "Designer False Ceiling",
      category: "finishing",
      quantity: totalBuiltUpArea,
      unit: "sq.ft",
      unitRate,
      totalCost: total,
      formula: `${formatNumber(totalBuiltUpArea)} sq.ft × ${formatINR(unitRate)} = ${formatINR(total)}`,
      rateSource: "Saint-Gobain gypsum board with cove lighting troughs",
    });
  }

  // 8. Premium Flooring Upgrade
  if (checkFeature(plan?.features, "premiumFlooring")) {
    const unitRate = 85;
    const total = round2(totalBuiltUpArea * unitRate);
    featureBreakdown.push({
      id: "premiumFlooring",
      label: "Premium Flooring Upgrade",
      category: "finishing",
      quantity: totalBuiltUpArea,
      unit: "sq.ft",
      unitRate,
      totalCost: total,
      formula: `${formatNumber(totalBuiltUpArea)} sq.ft × ${formatINR(unitRate)} = ${formatINR(total)}`,
      rateSource: "Delta for 4x2 Italian glazed vitrified tiles & premium installation",
    });
  }

  // 9. Interior Work
  if (checkFeature(plan?.features, "interiorWork")) {
    const unitRate = 140;
    const total = round2(totalBuiltUpArea * unitRate);
    featureBreakdown.push({
      id: "interiorWork",
      label: "Interior Woodwork & Storage",
      category: "finishing",
      quantity: totalBuiltUpArea,
      unit: "sq.ft",
      unitRate,
      totalCost: total,
      formula: `${formatNumber(totalBuiltUpArea)} sq.ft × ${formatINR(unitRate)} = ${formatINR(total)}`,
      rateSource: "Full height wardrobes, TV unit & paneling benchmark",
    });
  }

  // 10. Exterior Elevation Work
  if (checkFeature(plan?.features, "exteriorWork")) {
    const unitRate = 95;
    const total = round2(totalBuiltUpArea * unitRate);
    featureBreakdown.push({
      id: "exteriorWork",
      label: "Architectural Exterior Elevation",
      category: "exterior",
      quantity: totalBuiltUpArea,
      unit: "sq.ft",
      unitRate,
      totalCost: total,
      formula: `${formatNumber(totalBuiltUpArea)} sq.ft × ${formatINR(unitRate)} = ${formatINR(total)}`,
      rateSource: "Elevation grooves, stone texture cladding & exterior louvers",
    });
  }

  // 11. Specialized Electrical Package
  if (checkFeature(plan?.features, "electricalWork")) {
    const unitRate = 45;
    const total = round2(totalBuiltUpArea * unitRate);
    featureBreakdown.push({
      id: "electricalWork",
      label: "Specialized Electrical & Smart Fittings",
      category: "finishing",
      quantity: totalBuiltUpArea,
      unit: "sq.ft",
      unitRate,
      totalCost: total,
      formula: `${formatNumber(totalBuiltUpArea)} sq.ft × ${formatINR(unitRate)} = ${formatINR(total)}`,
      rateSource: "Modular switchboards, RCCB/MCB distribution & smart wiring provision",
    });
  }

  // 12. Specialized Plumbing & Sanitary Package
  if (checkFeature(plan?.features, "plumbingWork")) {
    const unitRate = 40;
    const total = round2(totalBuiltUpArea * unitRate);
    featureBreakdown.push({
      id: "plumbingWork",
      label: "Specialized Plumbing & Sanitary Fixtures",
      category: "finishing",
      quantity: totalBuiltUpArea,
      unit: "sq.ft",
      unitRate,
      totalCost: total,
      formula: `${formatNumber(totalBuiltUpArea)} sq.ft × ${formatINR(unitRate)} = ${formatINR(total)}`,
      rateSource: "CPVC/UPVC dual-line supply, premium diverters & sanitary fittings",
    });
  }

  /* --------------------------- external works --------------------------- */

  const externalWorksBreakdown: FeatureCostItem[] = [];

  // Compound Wall
  const perimeter = 2 * ((project.plotLength ?? 40) + (project.plotWidth ?? 30));
  const compoundLength =
    plan?.compoundWallLength && plan.compoundWallLength > 0
      ? plan.compoundWallLength
      : checkFeature(plan?.features, "compoundWall")
        ? perimeter
        : 0;
  if (compoundLength > 0) {
    const unitRate = 1250;
    const total = compoundLength * unitRate;
    externalWorksBreakdown.push({
      id: "compoundWall",
      label: "Boundary Compound Wall",
      category: "exterior",
      quantity: compoundLength,
      unit: "R.ft",
      unitRate,
      totalCost: total,
      formula: `${compoundLength} R.ft × ${formatINR(unitRate)} = ${formatINR(total)}`,
      rateSource: "6ft height masonry wall with plinth beam, plaster & coping",
    });
  }

  // Main Gate
  if (checkFeature(plan?.features, "mainGate")) {
    const unitRate = 35000;
    externalWorksBreakdown.push({
      id: "mainGate",
      label: "Main Entrance Gate",
      category: "exterior",
      quantity: 1,
      unit: "unit",
      unitRate,
      totalCost: unitRate,
      formula: `1 unit × ${formatINR(unitRate)} = ${formatINR(unitRate)}`,
      rateSource: "Heavy designer mild-steel gate with zinc chromate primer & paint",
    });
  }

  // Water Sump & Tank
  if (checkFeature(plan?.features, "waterTank")) {
    const unitRate = 45000;
    externalWorksBreakdown.push({
      id: "waterTank",
      label: "Underground Sump & Overhead Tank",
      category: "utility",
      quantity: 1,
      unit: "setup",
      unitRate,
      totalCost: unitRate,
      formula: `1 setup × ${formatINR(unitRate)} = ${formatINR(unitRate)}`,
      rateSource: "RCC underground sump with 1000L triple-layer overhead tank",
    });
  }

  // Borewell
  if (checkFeature(plan?.features, "borewell")) {
    const unitRate = 120000;
    externalWorksBreakdown.push({
      id: "borewell",
      label: "Borewell & Submersible Pump",
      category: "utility",
      quantity: 1,
      unit: "borewell",
      unitRate,
      totalCost: unitRate,
      formula: `1 borewell × ${formatINR(unitRate)} = ${formatINR(unitRate)}`,
      rateSource: "Drilling up to 250-300ft, casing pipe & 1.5HP submersible pump",
    });
  }

  // Solar System
  if (checkFeature(plan?.features, "solarSystem")) {
    const unitRate = 180000;
    externalWorksBreakdown.push({
      id: "solarSystem",
      label: "Rooftop Solar PV Setup",
      category: "utility",
      quantity: 1,
      unit: "3 kW system",
      unitRate,
      totalCost: unitRate,
      formula: `1 system × ${formatINR(unitRate)} = ${formatINR(unitRate)}`,
      rateSource: "3 kW on-grid solar photovoltaic panels with bi-directional meter",
    });
  }

  const featureCost = round2(featureBreakdown.reduce((sum, f) => sum + f.totalCost, 0));
  const externalWorksCost = round2(externalWorksBreakdown.reduce((sum, e) => sum + e.totalCost, 0));

  // Contingency 5%
  const subtotalBeforeContingency = materialCost + featureCost + externalWorksCost;
  const contingencyCost = round2(subtotalBeforeContingency * 0.05);
  const totalCost = round2(subtotalBeforeContingency + contingencyCost);
  const effectiveCostPerSqft = totalBuiltUpArea > 0 ? round2(totalCost / totalBuiltUpArea) : 0;

  for (const component of components) {
    component.sharePercent =
      component.included && totalCost > 0 ? round2(((component.cost ?? 0) / totalCost) * 100) : 0;
  }

  /* --------------------------- floor breakdown --------------------------- */

  const floorBreakdown: FloorCostBreakdown[] = [];
  const sharedWorks: SharedInfrastructureCost[] = [];

  // Foundation & Shared civil work represents ~16% of civil material cost
  const civilMaterials = includedComponents.filter(
    (c) => c.category === "Structural" || c.category === "Masonry",
  );
  const civilTotal = civilMaterials.reduce((sum, c) => sum + (c.cost ?? 0), 0);
  const finishingTotal = materialCost - civilTotal;

  const foundationCost = round2(civilTotal * 0.16);
  const remainingCivil = civilTotal - foundationCost;

  sharedWorks.push({
    name: "Foundation & Plinth Works",
    description: "Excavation, RCC footings, tie beams & damp proof course (DPC)",
    cost: foundationCost,
  });

  for (const ext of externalWorksBreakdown) {
    sharedWorks.push({
      name: ext.label,
      description: ext.rateSource,
      cost: ext.totalCost,
    });
  }

  const sharedTotal = sharedWorks.reduce((s, w) => s + w.cost, 0);

  // Distribute remaining civil and finishing per floor
  const civilPerFloor = round2(remainingCivil / floors);
  const finishingPerFloor = round2(finishingTotal / floors);

  for (let f = 0; f < floors; f++) {
    const floorName = getFloorName(f);
    // Find rooms on this floor
    const floorRooms: string[] = [];
    if (plan?.roomDistribution) {
      for (const [roomId, dist] of Object.entries(plan.roomDistribution)) {
        const count = dist?.[f] ?? 0;
        if (count > 0) {
          const roomDef = plan.rooms.find((r) => r.id === roomId);
          floorRooms.push(`${count} ${roomDef?.label ?? roomId}`);
        }
      }
    }
    const roomsDescription = floorRooms.length > 0 ? floorRooms.join(", ") : "Residential spaces";

    // Floor-specific features:
    const stairItems = featureBreakdown.filter((item) => item.category === "stairs");
    const totalStairCost = stairItems.reduce((sum, item) => sum + item.totalCost, 0);
    const stairCostPerFloor = floors > 1 ? round2(totalStairCost / (floors - 1)) : totalStairCost;

    let floorFeatureCost = 0;
    if (f === 0) {
      // Ground floor gets parking, kitchen, and initial staircase allocation
      floorFeatureCost += parkingSpaces * 45000;
      if (plan?.features.some((feat) => feat.id === "modularKitchen")) floorFeatureCost += 150000;
      if (totalStairCost > 0) floorFeatureCost += stairCostPerFloor;
    } else {
      // Upper floors share remaining stair allocation and balconies
      if (totalStairCost > 0 && floors > 1) floorFeatureCost += stairCostPerFloor;
      if (balconiesCount > 0 && floors > 1)
        floorFeatureCost += round2((50000 * balconiesCount) / (floors - 1));
    }

    const subtotal = round2(civilPerFloor + finishingPerFloor + floorFeatureCost);
    floorBreakdown.push({
      floorIndex: f,
      name: floorName,
      builtUpArea: builtUpAreaPerFloor,
      roomsDescription,
      civilCost: civilPerFloor,
      finishingCost: finishingPerFloor,
      featuresCost: floorFeatureCost,
      subtotal,
    });
  }

  /* --------------------------- category summary --------------------------- */

  const summaryCategories: CostCategorySummary[] = [
    {
      id: "base_structure",
      label: "Base Structural Works",
      cost: round2(civilTotal),
      percent: totalCost > 0 ? round2((civilTotal / totalCost) * 100) : 0,
      basis: "Cement, steel, sand, aggregate, bricks & RCC frame for full built-up area",
    },
    {
      id: "finishes_materials",
      label: "Finishing & Architectural Materials",
      cost: round2(finishingTotal),
      percent: totalCost > 0 ? round2((finishingTotal / totalCost) * 100) : 0,
      basis: "Flooring, wall putty, paints, primer, electrical & plumbing materials",
    },
    {
      id: "staircase",
      label: "Staircase Infrastructure",
      cost: round2(
        featureBreakdown
          .filter((f) => f.category === "stairs")
          .reduce((sum, f) => sum + f.totalCost, 0),
      ),
      percent:
        totalCost > 0
          ? round2(
              (featureBreakdown
                .filter((f) => f.category === "stairs")
                .reduce((sum, f) => sum + f.totalCost, 0) /
                totalCost) *
                100,
            )
          : 0,
      basis: `${internalStairs} internal + ${externalStairs} external flight(s)`,
    },
    {
      id: "selected_features",
      label: "Selected Building Features",
      cost: round2(
        featureBreakdown
          .filter((f) => f.category !== "stairs")
          .reduce((sum, f) => sum + f.totalCost, 0),
      ),
      percent:
        totalCost > 0
          ? round2(
              (featureBreakdown
                .filter((f) => f.category !== "stairs")
                .reduce((sum, f) => sum + f.totalCost, 0) /
                totalCost) *
                100,
            )
          : 0,
      basis: "Elevator, covered parking, modular kitchen, false ceiling & enhancements",
    },
    {
      id: "external_works",
      label: "External Works & Utilities",
      cost: externalWorksCost,
      percent: totalCost > 0 ? round2((externalWorksCost / totalCost) * 100) : 0,
      basis: "Compound wall, main entrance gate, water sump, borewell & solar setup",
    },
    {
      id: "contingency",
      label: "Contingency & Site Buffers (5%)",
      cost: contingencyCost,
      percent: totalCost > 0 ? round2((contingencyCost / totalCost) * 100) : 0,
      basis: "Recommended 5% buffer for statutory tests, site logistics & market fluctuations",
    },
  ];

  /* --------------------------- stats & audit --------------------------- */

  const sortedByCost = [...includedComponents].sort((a, b) => (b.cost ?? 0) - (a.cost ?? 0));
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

  const audit: DetailedAuditStep[] = [];

  if (project.plotArea !== null) {
    audit.push({
      input: `Plot length = ${formatNumber(project.plotLength ?? 0)} ft, Plot width = ${formatNumber(project.plotWidth ?? 0)} ft`,
      calculation: "Plot Area = Length × Width",
      result: `${formatNumber(project.plotArea)} sq.ft`,
    });
  }

  audit.push({
    input: `Built-up Area / Floor = ${formatNumber(builtUpAreaPerFloor)} sq.ft, Number of Floors = ${floors}`,
    calculation: `Total Built-up Area = ${formatNumber(builtUpAreaPerFloor)} sq.ft/floor × ${floors} floor(s)`,
    result: `${formatNumber(totalBuiltUpArea)} sq.ft`,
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
    }
  }

  for (const feat of [...featureBreakdown, ...externalWorksBreakdown]) {
    audit.push({
      input: `${feat.label}: quantity ${feat.quantity} ${feat.unit}, rate ${formatINR(feat.unitRate)} per ${feat.unit}`,
      calculation: feat.formula,
      result: formatINR(feat.totalCost),
    });
  }

  audit.push({
    input: "Contingency Reserve (5%)",
    calculation: `5% × (Material + Features + External) = 5% × ${formatINR(subtotalBeforeContingency)}`,
    result: formatINR(contingencyCost),
  });

  audit.push({
    input: "Comprehensive Project Cost",
    calculation: `Grand Total = Material (${formatINR(materialCost)}) + Features (${formatINR(featureCost)}) + External (${formatINR(externalWorksCost)}) + Contingency (${formatINR(contingencyCost)})`,
    result: formatINR(totalCost),
  });

  audit.push({
    input: `Total Built-up Area = ${formatNumber(totalBuiltUpArea)} sq.ft`,
    calculation: `Effective Cost / sq.ft = Grand Total (${formatINR(totalCost)}) ÷ Total Built-up Area (${formatNumber(totalBuiltUpArea)} sq.ft)`,
    result: `${formatINR(effectiveCostPerSqft)} / sq.ft`,
  });

  const assumptions = [
    QUANTITY_ENGINE_NOTE,
    DETAILED_METHOD_NOTE,
    ...QUANTITY_COEFFICIENTS.filter((c) => c.perSqft !== null).map(
      (c) => `${MATERIAL_BY_ID[c.materialId].label}: ${c.assumption}`,
    ),
  ];

  const structuredResult = compute26CategoriesEstimate({
    builtUpArea: totalBuiltUpArea,
    builtUpAreaPerFloor,
    floors,
    quality: project.quality,
    locationId,
    plotArea: project.plotArea,
    plotLength: project.plotLength,
    plotWidth: project.plotWidth,
    planSnapshot: plan,
    customRates,
  });

  return {
    method: "detailed",
    project: {
      ...project,
      floors,
      builtUpAreaPerFloor,
      totalBuiltUpArea,
      builtUpArea: totalBuiltUpArea,
      locationLabel: getLocation(locationId)?.label ?? project.locationLabel,
    },
    components,
    includedComponents,
    excludedComponents,
    materialCost,
    featureCost,
    externalWorksCost,
    contingencyCost: structuredResult.subtotals.contingency || contingencyCost,
    totalCost: structuredResult.totalCost,
    costPerSqft: structuredResult.costPerSqft,
    effectiveCostPerSqft: structuredResult.effectiveCostPerSqft,
    floors,
    builtUpAreaPerFloor,
    totalBuiltUpArea,
    floorBreakdown,
    sharedWorks,
    featureBreakdown: [...featureBreakdown, ...externalWorksBreakdown],
    summaryCategories,
    stats,
    budgetDifference:
      project.targetBudget !== null
        ? round2(project.targetBudget - structuredResult.totalCost)
        : null,
    budgetStatus:
      project.targetBudget !== null
        ? project.targetBudget >= structuredResult.totalCost
          ? "within"
          : "above"
        : "none",
    budgetStatusLabel:
      project.targetBudget !== null
        ? project.targetBudget >= structuredResult.totalCost
          ? "Within budget — within your target"
          : "Above budget — over your target"
        : "No target budget entered",
    audit,
    assumptions,
    calculatedAt: Date.now(),
    structuredResult,
    timeline: structuredResult.timeline,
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

export type DetailedField = "plotLength" | "plotWidth" | "builtUpArea" | "quality" | "targetBudget";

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
      missing: "Please enter the built-up area, or use Estimate Built-up Area to fill it in.",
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
    const trimmed = (rule.raw ?? "").toString().trim();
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
