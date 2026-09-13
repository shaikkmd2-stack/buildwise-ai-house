/**
 * BUILDWISE AI — 26-Category Structured Construction Estimation Engine.
 *
 * Implements an engineering-grade specification-aware estimation engine for
 * Indian residential building construction, compliant with IS 456 / CPWD benchmarks.
 * Responds dynamically to every civil inclusion, room count, material preference,
 * quality tier, and regional location factor.
 */

import { formatArea, formatINR, formatNumber, round2 } from "./calculator";
import type { QualityTier } from "./calculator";
import type { HousePlanSnapshot } from "./house-plan";
import { resolveLocation } from "./locations-data";
import { computeConstructionTimeline, type ProjectTimeline } from "./timeline";
import { getCityConstructionProfile } from "./india-rates-database";

export interface StructuredCostCategory {
  id: number;
  code: string;
  name: string;
  group:
    | "Substructure & Civil"
    | "Superstructure & Shell"
    | "Architectural Finishes"
    | "Services & Utilities"
    | "Site & External"
    | "Overhead & Professional";
  cost: number;
  percent: number;
  unitRate: number;
  unit: string;
  quantity: number;
  calculationBasis: string;
  specSummary: string;
}

export interface CostDriver {
  name: string;
  category: string;
  impactAmount: number;
  impactPercent: number;
  description: string;
  type: "base" | "quality_tier" | "inclusions" | "materials" | "regional_adjustment" | "overheads";
}

export interface ExecutiveSummary {
  totalCostFormatted: string;
  totalCostLakhsCrores: string;
  costPerSqftFormatted: string;
  totalAreaFormatted: string;
  durationFormatted: string;
  structuralFrame: string;
  qualityTier: string;
  locationLabel: string;
  keySpecs: string[];
}

export interface StructuredEstimateResult {
  categories: StructuredCostCategory[];
  totalCost: number;
  costPerSqft: number;
  effectiveCostPerSqft: number;
  costDrivers: CostDriver[];
  timeline: ProjectTimeline;
  executiveSummary: ExecutiveSummary;
  subtotals: {
    civilAndStructure: number;
    finishesAndTrades: number;
    servicesAndMep: number;
    siteAndExternal: number;
    indirectAndOverheads: number;
    substructure: number;
    superstructure: number;
    architecturalFinishes: number;
    servicesMEP: number;
    externalAndSustainability: number;
    contingency: number;
  };
}

export interface EngineProjectInput {
  builtUpArea: number;
  builtUpAreaPerFloor?: number;
  floors?: number;
  quality?: QualityTier | "";
  locationId?: string;
  plotArea?: number | null;
  plotLength?: number | null;
  plotWidth?: number | null;
  planSnapshot?: HousePlanSnapshot | null;
  customRates?: Record<string, number>;
}

/** Formats currency into Indian Lakhs or Crores representation */
export function formatINRInWords(amount: number): string {
  if (amount >= 10000000) {
    const cr = (amount / 10000000).toFixed(2);
    return `₹${cr} Crores`;
  }
  if (amount >= 100000) {
    const lk = (amount / 100000).toFixed(2);
    return `₹${lk} Lakhs`;
  }
  return formatINR(amount);
}

export function compute26CategoriesEstimate(input: EngineProjectInput): StructuredEstimateResult {
  const plan = input.planSnapshot;
  const floors = Math.max(1, input.floors || plan?.floors || 1);
  const totalBuiltUp = Math.max(
    200,
    input.builtUpArea ||
      plan?.totalBuiltUpArea ||
      (input.builtUpAreaPerFloor ? input.builtUpAreaPerFloor * floors : 1200),
  );
  const builtUpPerFloor = Math.max(
    100,
    input.builtUpAreaPerFloor ||
      (plan?.builtUpAreaPerFloor ? plan.builtUpAreaPerFloor : Math.round(totalBuiltUp / floors)),
  );

  const quality: QualityTier = (input.quality || "standard") as QualityTier;
  const locationInfo = resolveLocation(input.locationId || "national");
  const { profile: cityProfile, resolvedCityName } = getCityConstructionProfile(
    input.locationId || locationInfo?.city || "national",
  );
  const cityRates = cityProfile.rates;
  const labourRates = cityProfile.labourRates;
  const locFactor = cityProfile.logisticsFactor || locationInfo?.factor || 1.0;

  // Quality multiplier on unit materials & labor
  const qMultiplier =
    quality === "luxury" ? 1.62 : quality === "premium" ? 1.28 : quality === "basic" ? 0.86 : 1.0;

  // Room counts
  const bedrooms =
    plan?.rooms?.find((r) => r.id === "bedrooms")?.count ??
    Math.max(1, Math.round(totalBuiltUp / 500));
  const bathrooms =
    plan?.rooms?.find((r) => r.id === "bathrooms")?.count ??
    Math.max(1, Math.round(bedrooms * 0.9));
  const kitchens = plan?.rooms?.find((r) => r.id === "kitchens")?.count ?? 1;
  const livingRooms = plan?.rooms?.find((r) => r.id === "livingRooms")?.count ?? 1;
  const balconiesCount =
    plan?.balconiesCount || plan?.rooms?.find((r) => r.id === "balconies")?.count || 0;

  // Specific user selections
  const constructionType = plan?.constructionType || "framed";
  const isLoadBearing = constructionType === "load_bearing";
  const hasBasement = Boolean(plan?.basement);
  const hasLift = Boolean(plan?.lift);
  const parkingSpaces = plan?.parkingSpaces || 0;
  const compoundWallLength = plan?.compoundWallLength || 0;

  const features = new Set(plan?.features?.map((f) => f.id) || []);
  const hasModularKitchen =
    features.has("modularKitchen") ||
    (plan?.materialPreferences?.kitchenType?.includes("Modular") ?? false);
  const hasFalseCeiling =
    features.has("falseCeiling") ||
    (plan?.materialPreferences?.falseCeilingType?.includes("Gypsum") ?? false);
  const hasInteriorWork =
    features.has("interiorWork") || quality === "premium" || quality === "luxury";
  const hasExteriorElevation =
    features.has("exteriorWork") || quality === "premium" || quality === "luxury";
  const hasSolar = features.has("solarSystem");
  const hasWaterTank = features.has("waterTank");
  const hasBorewell = features.has("borewell");
  const hasCompoundWall = features.has("compoundWall") || compoundWallLength > 0;
  const hasMainGate = features.has("mainGate");

  // Material preferences from user input
  const planAny = (plan || {}) as Record<string, unknown>;
  const matPrefs = plan?.materialPreferences || {};
  const flooringSpec = String(matPrefs.flooring || planAny.flooring || "");
  const doorsWindowsSpec = String(matPrefs.doorsWindows || planAny.doorsWindows || "");
  const paintSpec = String(
    matPrefs.paintFinishing || planAny.paintFinishing || planAny.paint || "",
  );
  const electricalSpec = String(matPrefs.electrical || planAny.electrical || "");
  const plumbingSpec = String(matPrefs.plumbing || planAny.plumbing || "");
  const cementPref = String(matPrefs.cementType || planAny.cementType || planAny.cement || "");
  const steelPref = String(matPrefs.steelGrade || planAny.steelGrade || planAny.steel || "");
  const sandPref = String(matPrefs.sandType || planAny.sandType || planAny.sand || "");
  const brickPref = String(matPrefs.brickType || planAny.brickType || planAny.brick || "");

  /* ------------------------------------------------------------------ */
  /* Specification Resolution — User Choice Trumps Quality Tier Default */
  /* ------------------------------------------------------------------ */

  // 1. Flooring specification resolution
  let activeFlooringKey: "ceramic" | "vitrified" | "granite" | "marble" = "vitrified";
  let flooringDesc = "Vitrified tiles (2×2 / 4×2) in living, dining and bedrooms";
  if (flooringSpec) {
    if (flooringSpec.includes("Italian Marble") || flooringSpec.toLowerCase().includes("marble")) {
      activeFlooringKey = "marble";
      flooringDesc =
        "Imported Italian marble / engineered hardwood in living/master suite + large vitrified slabs";
    } else if (
      flooringSpec.includes("Polished Granite") ||
      flooringSpec.toLowerCase().includes("granite")
    ) {
      activeFlooringKey = "granite";
      flooringDesc =
        "Polished granite slabs in corridors & 4×2 glazed vitrified tiles in all rooms";
    } else if (
      flooringSpec.includes("Standard Ceramic") ||
      flooringSpec.toLowerCase().includes("ceramic") ||
      flooringSpec.toLowerCase().includes("kota")
    ) {
      activeFlooringKey = "ceramic";
      flooringDesc = "Standard ceramic anti-skid tiles and Kota stone";
    } else {
      activeFlooringKey = "vitrified";
      flooringDesc = "Vitrified tiles (2×2 / 4×2) in living, dining and bedrooms";
    }
  } else {
    if (quality === "luxury") {
      activeFlooringKey = "marble";
      flooringDesc =
        "Imported Italian marble / engineered hardwood in living/master suite + large vitrified slabs";
    } else if (quality === "premium") {
      activeFlooringKey = "granite";
      flooringDesc =
        "Polished granite slabs in corridors & 4×2 glazed vitrified tiles in all rooms";
    } else if (quality === "basic") {
      activeFlooringKey = "ceramic";
      flooringDesc = "Standard ceramic anti-skid tiles and Kota stone";
    } else {
      activeFlooringKey = "vitrified";
      flooringDesc = "Vitrified tiles (2×2 / 4×2) in living, dining and bedrooms";
    }
  }

  // 2. Doors & Windows specification resolution
  let activeMainDoorKey: "flush" | "hardwood" | "premiumTeak" = "premiumTeak";
  let activeWindowsKey: "aluminium" | "upvc" | "premiumSystem" = "upvc";
  let dwDesc =
    "Teak main door with mortise locks, factory flush doors & 3-track UPVC windows with mosquito mesh";
  if (doorsWindowsSpec) {
    if (doorsWindowsSpec.includes("Solid Hardwood")) {
      activeMainDoorKey = "premiumTeak";
      activeWindowsKey = "premiumSystem";
      dwDesc =
        "Solid hardwood carved entrance, veneer flush internal doors & thermal double-glazed acoustic UPVC windows";
    } else if (doorsWindowsSpec.includes("Teak Wood")) {
      activeMainDoorKey = "premiumTeak";
      activeWindowsKey = "upvc";
      dwDesc =
        "Teak main door with mortise locks, factory flush doors & 3-track UPVC windows with mosquito mesh";
    } else if (doorsWindowsSpec.includes("Engineered Flush")) {
      activeMainDoorKey = "hardwood";
      activeWindowsKey = "aluminium";
      dwDesc = "Engineered flush doors and standard anodized aluminium windows";
    }
  } else {
    if (quality === "luxury") {
      activeMainDoorKey = "premiumTeak";
      activeWindowsKey = "premiumSystem";
      dwDesc =
        "Solid hardwood carved entrance, veneer flush internal doors & thermal double-glazed acoustic UPVC windows";
    } else if (quality === "premium") {
      activeMainDoorKey = "premiumTeak";
      activeWindowsKey = "upvc";
      dwDesc =
        "Teak main door with mortise locks, factory flush doors & 3-track UPVC windows with mosquito mesh";
    } else if (quality === "basic") {
      activeMainDoorKey = "hardwood";
      activeWindowsKey = "aluminium";
      dwDesc = "Engineered flush doors and standard anodized aluminium windows";
    }
  }

  // 3. Electrical & Automation specification resolution
  let activeElectricalKey: "economyFr" | "standardFrls" | "premiumZeroHalogen" = "standardFrls";
  let elecDesc = "Concealed copper FRLS wiring with Anchor/Havells modular switches and MCBs";
  if (electricalSpec) {
    if (electricalSpec.includes("Smart Automation")) {
      activeElectricalKey = "premiumZeroHalogen";
      elecDesc =
        "Schneider/Legrand modular switches, smart automation provisions, tiered DBs & EV charger outlet";
    } else if (electricalSpec.includes("Concealed Copper")) {
      activeElectricalKey = "standardFrls";
      elecDesc =
        "Polycab FRLS copper wiring, Legrand Arteor modular switches, AC circuits in all bedrooms";
    } else if (electricalSpec.includes("Standard ISI")) {
      activeElectricalKey = "economyFr";
      elecDesc = "Standard ISI conduits, copper wiring and basic modular switch plates";
    }
  } else {
    if (quality === "luxury") {
      activeElectricalKey = "premiumZeroHalogen";
      elecDesc =
        "Schneider/Legrand modular switches, smart automation provisions, tiered DBs & EV charger outlet";
    } else if (quality === "premium") {
      activeElectricalKey = "standardFrls";
      elecDesc =
        "Polycab FRLS copper wiring, Legrand Arteor modular switches, AC circuits in all bedrooms";
    } else if (quality === "basic") {
      activeElectricalKey = "economyFr";
      elecDesc = "Standard ISI conduits, copper wiring and basic modular switch plates";
    }
  }

  // 4. Plumbing & Sanitary specification resolution
  let activePlumbingKey: "economyPvcCpvc" | "standardCpvc" | "premiumDual" = "standardCpvc";
  let activeSanitaryKey: "economy" | "standard" | "premium" = "standard";
  let plumbDesc = "Concealed CPVC/SWR piping with Jaquar/Cera fittings and wall-hung EWCs";
  if (plumbingSpec) {
    if (plumbingSpec.includes("Diverter Systems")) {
      activePlumbingKey = "premiumDual";
      activeSanitaryKey = "premium";
      plumbDesc =
        "Grohe/Kohler diverters, concealed cisterns, thermostatic mixers & brass valve trims";
    } else if (plumbingSpec.includes("Premium Sanitaryware")) {
      activePlumbingKey = "standardCpvc";
      activeSanitaryKey = "premium";
      plumbDesc =
        "Jaquar/Kohler sanitaryware, concealed single-lever diverters & CPVC hot/cold loops";
    } else if (plumbingSpec.includes("Standard PVC")) {
      activePlumbingKey = "economyPvcCpvc";
      activeSanitaryKey = "economy";
      plumbDesc = "Standard PVC/CPVC plumbing lines with Cera/Parryware basic sanitary fittings";
    }
  } else {
    if (quality === "luxury") {
      activePlumbingKey = "premiumDual";
      activeSanitaryKey = "premium";
      plumbDesc =
        "Grohe/Kohler diverters, concealed cisterns, thermostatic mixers & brass valve trims";
    } else if (quality === "premium") {
      activePlumbingKey = "standardCpvc";
      activeSanitaryKey = "premium";
      plumbDesc =
        "Jaquar/Kohler sanitaryware, concealed single-lever diverters & CPVC hot/cold loops";
    } else if (quality === "basic") {
      activePlumbingKey = "economyPvcCpvc";
      activeSanitaryKey = "economy";
      plumbDesc = "Standard PVC/CPVC plumbing lines with Cera/Parryware basic sanitary fittings";
    }
  }

  // 5. Paint specification resolution
  let activePaintKey: "economy" | "standard" | "premium" = "standard";
  let paintDesc = "Two coats acrylic emulsion on walls & weather-proof exterior silicone paint";
  if (paintSpec) {
    if (paintSpec.includes("Luxury Silk")) {
      activePaintKey = "premium";
      paintDesc =
        "Asian Royale Luxury Velvet emulsion with 2 coats acrylic putty + exterior PU texture finish";
    } else if (paintSpec.includes("Premium Acrylic")) {
      activePaintKey = "standard";
      paintDesc =
        "Asian Paints Royale / Berger Silk emulsion with putty and antifungal exterior Apex";
    } else if (paintSpec.includes("Standard Plastic")) {
      activePaintKey = "economy";
      paintDesc = "Standard plastic emulsion with white cement putty base";
    }
  } else {
    if (quality === "luxury") {
      activePaintKey = "premium";
      paintDesc =
        "Asian Royale Luxury Velvet emulsion with 2 coats acrylic putty + exterior PU texture finish";
    } else if (quality === "premium") {
      activePaintKey = "standard";
      paintDesc =
        "Asian Paints Royale / Berger Silk emulsion with putty and antifungal exterior Apex";
    } else if (quality === "basic") {
      activePaintKey = "economy";
      paintDesc = "Standard plastic emulsion with white cement putty base";
    }
  }

  // 6. Civil Materials: Cement, Steel, Sand, Bricks
  let activeCementKey: "opc" | "ppc" | "premium" = "opc";
  if (cementPref) {
    if (cementPref.toLowerCase().includes("ppc")) activeCementKey = "ppc";
    else if (cementPref.toLowerCase().includes("premium")) activeCementKey = "premium";
    else activeCementKey = "opc";
  } else {
    if (quality === "luxury") activeCementKey = "premium";
    else if (quality === "basic") activeCementKey = "ppc";
    else activeCementKey = "opc";
  }

  let activeSteelKey: "fe415" | "fe500" | "fe500d" = "fe500";
  if (steelPref) {
    if (
      steelPref.toLowerCase().includes("550") ||
      steelPref.toLowerCase().includes("primary") ||
      steelPref.toLowerCase().includes("500d")
    ) {
      activeSteelKey = "fe500d";
    } else if (steelPref.toLowerCase().includes("415")) {
      activeSteelKey = "fe415";
    } else {
      activeSteelKey = "fe500";
    }
  } else {
    if (quality === "luxury" || quality === "premium") activeSteelKey = "fe500d";
    else if (quality === "basic") activeSteelKey = "fe415";
    else activeSteelKey = "fe500";
  }

  let activeSandKey: "riverSand" | "mSand" | "plasteringSand" = "mSand";
  if (sandPref) {
    if (sandPref.toLowerCase().includes("river")) activeSandKey = "riverSand";
    else if (sandPref.toLowerCase().includes("plaster")) activeSandKey = "plasteringSand";
    else activeSandKey = "mSand";
  } else {
    if (quality === "luxury") activeSandKey = "riverSand";
    else activeSandKey = "mSand";
  }

  let activeBrickKey: "redClay" | "flyAsh" | "aacBlock" = "redClay";
  if (brickPref) {
    if (brickPref.toLowerCase().includes("aac")) activeBrickKey = "aacBlock";
    else if (brickPref.toLowerCase().includes("fly")) activeBrickKey = "flyAsh";
    else activeBrickKey = "redClay";
  } else {
    if (quality === "luxury") activeBrickKey = "aacBlock";
    else if (quality === "basic") activeBrickKey = "flyAsh";
    else activeBrickKey = "redClay";
  }

  // Exact Unit Rates from City Database or User Overrides
  const cementRate = input.customRates?.cement ?? cityRates.cement[activeCementKey].rate;
  const steelRatePerKg =
    input.customRates?.steel ??
    (cityRates.steel[activeSteelKey].secondaryRate ||
      Math.round(cityRates.steel[activeSteelKey].rate / 1000));
  const sandRate = input.customRates?.sand ?? cityRates.sand[activeSandKey].rate;
  const aggRate = input.customRates?.aggregate ?? cityRates.aggregate.coarse20mm.rate;
  const brickRate = input.customRates?.bricks ?? cityRates.bricks[activeBrickKey].rate;
  const flooringRate = input.customRates?.flooring ?? cityRates.flooring[activeFlooringKey].rate;

  // Composite indices representing actual market variations across Indian cities
  const civilMaterialIndex =
    (cementRate / 380) * 0.35 +
    (steelRatePerKg / 68) * 0.35 +
    (sandRate / 55) * 0.15 +
    (aggRate / 38) * 0.15;
  const labourIndex = labourRates.blendedDaily / 780;

  /* ------------------------------------------------------------------ */
  /* 1. Site Work & Excavation                                          */
  /* ------------------------------------------------------------------ */
  const baseExcavationRate = hasBasement ? 185 : 48;
  const excavationRate = Math.round(baseExcavationRate * labourIndex * locFactor);
  const excavationCost = round2(builtUpPerFloor * excavationRate);
  const cat1: StructuredCostCategory = {
    id: 1,
    code: "SITE_EXC",
    name: "Site Work & Excavation",
    group: "Substructure & Civil",
    cost: excavationCost,
    percent: 0,
    unitRate: excavationRate,
    unit: "sq.ft footprint",
    quantity: builtUpPerFloor,
    calculationBasis: hasBasement
      ? `${formatArea(builtUpPerFloor)} footprint × ₹${excavationRate}/sq.ft (deep basement excavation, soil shoring & clearing)`
      : `${formatArea(builtUpPerFloor)} footprint × ₹${excavationRate}/sq.ft (footing trench excavation, site clearing & layout centerlines)`,
    specSummary: hasBasement
      ? "Deep mechanical basement excavation, de-watering & heavy earthwork shoring"
      : "Manual/machine footing trenching, site leveling, setting out & debris clearing",
  };

  /* ------------------------------------------------------------------ */
  /* 2. Foundation & Substructure                                       */
  /* ------------------------------------------------------------------ */
  let baseFoundationRate = 180;
  let foundationDesc = "Isolated column footings, RCC tie beams & plinth murrum compaction";
  if (hasBasement) {
    baseFoundationRate = 285;
    foundationDesc = "Reinforced concrete raft foundation & retaining wall substructure";
  } else if (isLoadBearing) {
    baseFoundationRate = 135;
    foundationDesc = "Deep stepped masonry footings & concrete plinth bed";
  } else if (quality === "luxury") {
    baseFoundationRate = 215;
    foundationDesc =
      "Heavy isolated footings, combined strap beams & anti-termite chemical barrier";
  }
  const foundationUnitRate = Math.round(
    baseFoundationRate * (0.6 * civilMaterialIndex + 0.4 * labourIndex) * locFactor,
  );
  const foundationCost = round2(builtUpPerFloor * foundationUnitRate);
  const cat2: StructuredCostCategory = {
    id: 2,
    code: "FOUNDATION",
    name: "Foundation & Substructure",
    group: "Substructure & Civil",
    cost: foundationCost,
    percent: 0,
    unitRate: foundationUnitRate,
    unit: "sq.ft footprint",
    quantity: builtUpPerFloor,
    calculationBasis: `${formatArea(builtUpPerFloor)} ground footprint × ₹${foundationUnitRate}/sq.ft (Cement ₹${cementRate}/bag, Sand ₹${sandRate}/cft)`,
    specSummary: foundationDesc,
  };

  /* ------------------------------------------------------------------ */
  /* 3. RCC Structure (Columns, Beams, Slabs)                           */
  /* ------------------------------------------------------------------ */
  let baseRccRatePerSqft = isLoadBearing ? 240 : 385;
  if (floors > 1 && !isLoadBearing) {
    baseRccRatePerSqft += (floors - 1) * 18;
  }
  if (activeSteelKey === "fe500d") baseRccRatePerSqft += 28;
  else if (activeSteelKey === "fe415") baseRccRatePerSqft -= 18;

  const rccUnitRate = Math.round(
    baseRccRatePerSqft * (0.65 * civilMaterialIndex + 0.35 * labourIndex) * locFactor,
  );
  const rccCost = round2(totalBuiltUp * rccUnitRate);
  const cat3: StructuredCostCategory = {
    id: 3,
    code: "RCC_STRUCT",
    name: "RCC Structure (Columns, Beams, Slabs)",
    group: "Substructure & Civil",
    cost: rccCost,
    percent: 0,
    unitRate: rccUnitRate,
    unit: "sq.ft built-up",
    quantity: totalBuiltUp,
    calculationBasis: `${formatArea(totalBuiltUp)} built-up area × ₹${rccUnitRate}/sq.ft (Steel ${cityRates.steel[activeSteelKey].gradeOrBrand} @ ₹${steelRatePerKg}/kg, Cement @ ₹${cementRate}/bag)`,
    specSummary: isLoadBearing
      ? "RCC roof slabs (M20) & lintel tie bands on load-bearing masonry walls"
      : `M20/M25 concrete, ${cityRates.steel[activeSteelKey].gradeOrBrand} rebar (@ ₹${steelRatePerKg}/kg), columns, beams & slabs across ${floors} floor level(s)`,
  };

  /* ------------------------------------------------------------------ */
  /* 4. Masonry & Wall Construction                                     */
  /* ------------------------------------------------------------------ */
  const baseMasonryRate = isLoadBearing ? 210 : 165;
  const brickFactor = (brickRate / 8.5) * 0.55 + (cementRate / 380) * 0.2 + labourIndex * 0.25;
  const masonryUnitRate = Math.round(baseMasonryRate * brickFactor * locFactor);
  const masonryCost = round2(totalBuiltUp * masonryUnitRate);
  const cat4: StructuredCostCategory = {
    id: 4,
    code: "MASONRY",
    name: "Masonry & Wall Construction",
    group: "Superstructure & Shell",
    cost: masonryCost,
    percent: 0,
    unitRate: masonryUnitRate,
    unit: "sq.ft built-up",
    quantity: totalBuiltUp,
    calculationBasis: `${formatArea(totalBuiltUp)} built-up × ₹${masonryUnitRate}/sq.ft (${cityRates.bricks[activeBrickKey].gradeOrBrand} @ ₹${brickRate}/pc & cement mortar)`,
    specSummary: `${cityRates.bricks[activeBrickKey].gradeOrBrand} masonry with 1:6 cement-sand mortar for 9" external & 4.5" partition walls`,
  };

  /* ------------------------------------------------------------------ */
  /* 5. Plastering (Internal & External)                                */
  /* ------------------------------------------------------------------ */
  const basePlasterRate = quality === "luxury" ? 145 : quality === "premium" ? 128 : 110;
  const plasterUnitRate = Math.round(
    basePlasterRate *
      ((cementRate / 380) * 0.3 + (sandRate / 55) * 0.3 + labourIndex * 0.4) *
      locFactor,
  );
  const plasterCost = round2(totalBuiltUp * plasterUnitRate);
  const cat5: StructuredCostCategory = {
    id: 5,
    code: "PLASTERING",
    name: "Plastering (Internal & External)",
    group: "Superstructure & Shell",
    cost: plasterCost,
    percent: 0,
    unitRate: plasterUnitRate,
    unit: "sq.ft built-up",
    quantity: totalBuiltUp,
    calculationBasis: `${formatArea(totalBuiltUp)} × ₹${plasterUnitRate}/sq.ft (Sand: ${cityRates.sand[activeSandKey].gradeOrBrand} @ ₹${sandRate}/cft)`,
    specSummary:
      "Internal 12mm smooth cement/gypsum finish + External 20mm 2-coat sand-faced waterproof plaster",
  };

  /* ------------------------------------------------------------------ */
  /* 6. Waterproofing (Terrace, Toilets, Basement)                      */
  /* ------------------------------------------------------------------ */
  const wpObj =
    quality === "luxury" || quality === "premium"
      ? cityRates.waterproofing.premiumMembrane
      : cityRates.waterproofing.standardPolymer;
  const wpMaterialFactor = wpObj.rate / 42;
  const toiletWpCost = bathrooms * (quality === "luxury" ? 18000 : 13500) * wpMaterialFactor;
  const terraceWpCost = builtUpPerFloor * (quality === "luxury" ? 95 : 72) * wpMaterialFactor;
  const basementWpCost = hasBasement ? builtUpPerFloor * 95 * wpMaterialFactor : 0;
  const totalWaterproofing = round2((toiletWpCost + terraceWpCost + basementWpCost) * locFactor);
  const cat6: StructuredCostCategory = {
    id: 6,
    code: "WATERPROOF",
    name: "Waterproofing (Terrace, Toilets, Basement)",
    group: "Superstructure & Shell",
    cost: totalWaterproofing,
    percent: 0,
    unitRate: round2(totalWaterproofing / totalBuiltUp),
    unit: "package",
    quantity: 1,
    calculationBasis: `${bathrooms} bathroom sunken slabs (${formatINR(toiletWpCost)}) + ${formatArea(builtUpPerFloor)} terrace (${formatINR(terraceWpCost)})${hasBasement ? ` + basement tanking (${formatINR(basementWpCost)})` : ""}`,
    specSummary: `${wpObj.label} (${wpObj.gradeOrBrand}) for wet areas, sunken slabs & terrace`,
  };

  /* ------------------------------------------------------------------ */
  /* 7. Flooring & Wall Tiling                                          */
  /* ------------------------------------------------------------------ */
  const wallTileRate =
    quality === "luxury" || quality === "premium"
      ? cityRates.wallTiles.designerVitrified.rate
      : cityRates.wallTiles.standardCeramic.rate;
  const tileLayingLabor = Math.round(28 * (labourRates.mason / 950));
  const effectiveFlooringUnitRate = Math.round(
    (flooringRate + tileLayingLabor) * (quality === "luxury" ? 1.05 : 1.0),
  );
  const floorTilingCost = round2(totalBuiltUp * 0.78 * effectiveFlooringUnitRate * locFactor);
  const dadoTilingCost = round2(
    (bathrooms * 26000 + kitchens * 12000) * (wallTileRate / 52) * locFactor,
  );
  const totalFlooringCost = round2(floorTilingCost + dadoTilingCost);
  const cat7: StructuredCostCategory = {
    id: 7,
    code: "FLOORING",
    name: "Flooring & Wall Tiling",
    group: "Architectural Finishes",
    cost: totalFlooringCost,
    percent: 0,
    unitRate: Math.round(totalFlooringCost / totalBuiltUp),
    unit: "sq.ft built-up",
    quantity: totalBuiltUp,
    calculationBasis: `${formatArea(Math.round(totalBuiltUp * 0.78))} floor (${cityRates.flooring[activeFlooringKey].gradeOrBrand} @ ₹${flooringRate}/sq.ft + ₹${tileLayingLabor}/sq.ft laying) + ${bathrooms} bath dado & kitchen tiles (${formatINR(dadoTilingCost)})`,
    specSummary: flooringDesc,
  };

  /* ------------------------------------------------------------------ */
  /* 8. Doors & Windows                                                 */
  /* ------------------------------------------------------------------ */
  const mainDoorPrice = cityRates.doors[activeMainDoorKey].rate;
  const windowPricePerSqft = cityRates.windows[activeWindowsKey].rate;
  const approxDoorsCount = bedrooms + 3;
  const approxWindowSqft = Math.round(totalBuiltUp * 0.12);
  const doorCostCalc = mainDoorPrice + (approxDoorsCount - 1) * cityRates.doors.flush.rate;
  const windowCostCalc = approxWindowSqft * windowPricePerSqft;
  const doorWindowCost = round2((doorCostCalc + windowCostCalc) * locFactor);
  const cat8: StructuredCostCategory = {
    id: 8,
    code: "DOORS_WINDOWS",
    name: "Doors & Windows",
    group: "Architectural Finishes",
    cost: doorWindowCost,
    percent: 0,
    unitRate: Math.round(doorWindowCost / totalBuiltUp),
    unit: "sq.ft built-up",
    quantity: totalBuiltUp,
    calculationBasis: `Main door (${cityRates.doors[activeMainDoorKey].gradeOrBrand} ₹${formatINR(mainDoorPrice)}) + ${approxDoorsCount - 1} internal flush doors + ${approxWindowSqft} sq.ft ${cityRates.windows[activeWindowsKey].gradeOrBrand} windows (@ ₹${windowPricePerSqft}/sq.ft)`,
    specSummary: dwDesc,
  };

  /* ------------------------------------------------------------------ */
  /* 9. Electrical & Automation                                         */
  /* ------------------------------------------------------------------ */
  const baseElectricalRate = cityRates.electrical[activeElectricalKey].secondaryRate || 120;
  const electricalUnitRate = Math.round(baseElectricalRate * locFactor);
  const electricalCost = round2(totalBuiltUp * electricalUnitRate);
  const cat9: StructuredCostCategory = {
    id: 9,
    code: "ELECTRICAL",
    name: "Electrical & Automation",
    group: "Services & Utilities",
    cost: electricalCost,
    percent: 0,
    unitRate: electricalUnitRate,
    unit: "sq.ft built-up",
    quantity: totalBuiltUp,
    calculationBasis: `${formatArea(totalBuiltUp)} × ₹${electricalUnitRate}/sq.ft (${cityRates.electrical[activeElectricalKey].gradeOrBrand})`,
    specSummary: elecDesc,
  };

  /* ------------------------------------------------------------------ */
  /* 10. Plumbing & Sanitary                                            */
  /* ------------------------------------------------------------------ */
  const plumbingMaterialRate = cityRates.plumbing[activePlumbingKey].rate;
  const sanitarySetRate = cityRates.sanitaryware[activeSanitaryKey].rate;
  const plumbingBase =
    bathrooms * (plumbingMaterialRate + sanitarySetRate) +
    kitchens * 18000 +
    totalBuiltUp * 28 * (labourRates.plumber / 880);
  const plumbingCost = round2(plumbingBase * locFactor);
  const cat10: StructuredCostCategory = {
    id: 10,
    code: "PLUMBING",
    name: "Plumbing & Sanitary",
    group: "Services & Utilities",
    cost: plumbingCost,
    percent: 0,
    unitRate: round2(plumbingCost / totalBuiltUp),
    unit: "sq.ft built-up",
    quantity: totalBuiltUp,
    calculationBasis: `${bathrooms} bathrooms (${cityRates.sanitaryware[activeSanitaryKey].gradeOrBrand} + ${cityRates.plumbing[activePlumbingKey].gradeOrBrand}) + ${kitchens} kitchen + drainage lines`,
    specSummary: plumbDesc,
  };

  /* ------------------------------------------------------------------ */
  /* 11. Painting & Wall Finishing                                      */
  /* ------------------------------------------------------------------ */
  const paintMaterialRate = cityRates.paint[activePaintKey].rate;
  const painterLaborSqft = Math.round(18 * (labourRates.painter / 850));
  const paintUnitRate = Math.round((paintMaterialRate * 0.22 + painterLaborSqft) * locFactor);
  const paintingCost = round2(totalBuiltUp * paintUnitRate);
  const cat11: StructuredCostCategory = {
    id: 11,
    code: "PAINTING",
    name: "Painting & Wall Finishing",
    group: "Architectural Finishes",
    cost: paintingCost,
    percent: 0,
    unitRate: paintUnitRate,
    unit: "sq.ft built-up",
    quantity: totalBuiltUp,
    calculationBasis: `${formatArea(totalBuiltUp)} × ₹${paintUnitRate}/sq.ft (${cityRates.paint[activePaintKey].gradeOrBrand} @ ₹${paintMaterialRate}/L + ₹${painterLaborSqft}/sq.ft labor)`,
    specSummary: paintDesc,
  };

  /* ------------------------------------------------------------------ */
  /* 12. Kitchen & Cabinetry                                            */
  /* ------------------------------------------------------------------ */
  let kitchenCost = kitchens * 45000;
  let kitchenDesc = "Black granite counter with stainless steel sink & plumbing provisions";
  if (hasModularKitchen || quality === "luxury" || quality === "premium") {
    const isLuxury = quality === "luxury";
    const modItem = isLuxury ? cityRates.kitchen.premiumModular : cityRates.kitchen.standardModular;
    const rftPerKitchen = isLuxury ? 45 : 35;
    const modularPackRate = modItem.rate * rftPerKitchen + (isLuxury ? 85000 : 45000);
    kitchenCost = kitchens * modularPackRate;
    kitchenDesc = isLuxury
      ? `Luxury modular kitchen with quartz counter (${modItem.gradeOrBrand}), acrylic shutters & chimney`
      : `L-shaped modular kitchen (${modItem.gradeOrBrand}) with marine plywood carcasses & granite top`;
  }
  kitchenCost = round2(kitchenCost * locFactor);
  const cat12: StructuredCostCategory = {
    id: 12,
    code: "KITCHEN",
    name: "Kitchen & Cabinetry",
    group: "Architectural Finishes",
    cost: kitchenCost,
    percent: 0,
    unitRate: round2(kitchenCost / kitchens),
    unit: "kitchen unit",
    quantity: kitchens,
    calculationBasis: `${kitchens} kitchen(s) × ₹${formatINR(kitchenCost / kitchens)}`,
    specSummary: kitchenDesc,
  };

  /* ------------------------------------------------------------------ */
  /* 13. False Ceiling & Lighting                                       */
  /* ------------------------------------------------------------------ */
  let falseCeilingCost = 0;
  let fcDesc = "Simple perimeter POP cornice borders";
  if (hasFalseCeiling || quality === "luxury" || quality === "premium") {
    const coverageArea = Math.round(totalBuiltUp * 0.75);
    const fcRate = quality === "luxury" ? 150 : quality === "premium" ? 115 : 90;
    falseCeilingCost = coverageArea * fcRate;
    fcDesc =
      quality === "luxury"
        ? "Gypsum cove lighting ceiling with wooden rafters and acoustic treatment in living/master"
        : "Saint-Gobain Gyproc false ceiling with perimeter cove lighting troughs in living & bedrooms";
  } else {
    falseCeilingCost = totalBuiltUp * 15;
  }
  falseCeilingCost = round2(falseCeilingCost * locFactor);
  const cat13: StructuredCostCategory = {
    id: 13,
    code: "FALSE_CEILING",
    name: "False Ceiling & Lighting",
    group: "Architectural Finishes",
    cost: falseCeilingCost,
    percent: 0,
    unitRate: round2(falseCeilingCost / totalBuiltUp),
    unit: "sq.ft built-up",
    quantity: totalBuiltUp,
    calculationBasis:
      hasFalseCeiling || quality !== "basic"
        ? `${formatArea(Math.round(totalBuiltUp * 0.75))} coverage × ₹${round2(falseCeilingCost / Math.round(totalBuiltUp * 0.75))}/sq.ft`
        : `${formatArea(totalBuiltUp)} × ₹15/sq.ft (basic POP edge cornices)`,
    specSummary: fcDesc,
  };

  /* ------------------------------------------------------------------ */
  /* 14. Staircase, Railing & Elevator                                  */
  /* ------------------------------------------------------------------ */
  const internalStairFlights = floors > 1 ? floors - 1 : plan?.staircase ? 1 : 0;
  const userSteps = parseInt(plan?.staircaseStepsRequired || "0", 10) || 0;
  let stairCost = 0;
  if (userSteps > 0) {
    stairCost = userSteps * (quality === "luxury" ? 4800 : 3400);
  } else if (internalStairFlights > 0) {
    stairCost = internalStairFlights * (quality === "luxury" ? 95000 : 65000);
  }
  const liftCount = plan?.liftCount ?? (hasLift ? 1 : 0);
  const liftCost = liftCount > 0 ? liftCount * (quality === "luxury" ? 650000 : 550000) : 0;
  const totalCirculationCost = round2((stairCost + liftCost) * locFactor);
  const cat14: StructuredCostCategory = {
    id: 14,
    code: "STAIRCASE",
    name: liftCount > 0 ? "Staircase, Railing & Elevator" : "Staircase & Railing",
    group: "Substructure & Civil",
    cost: totalCirculationCost,
    percent: 0,
    unitRate:
      totalCirculationCost > 0
        ? userSteps > 0
          ? Math.round(totalCirculationCost / userSteps)
          : Math.round(totalCirculationCost / Math.max(1, internalStairFlights + liftCount))
        : 0,
    unit: liftCount > 0 ? "circulation pkg" : userSteps > 0 ? "steps" : "flight(s)",
    quantity: userSteps > 0 ? userSteps : Math.max(1, internalStairFlights + liftCount),
    calculationBasis:
      liftCount > 0
        ? `${internalStairFlights} flight(s) staircase (${formatINR(stairCost * locFactor)}) + ${liftCount} residential elevator (${formatINR(liftCost * locFactor)})`
        : userSteps > 0
          ? `${userSteps} steps with granite treads, risers & SS/glass balustrade`
          : `${internalStairFlights} flight(s) RCC staircase with polished granite & SS railing`,
    specSummary:
      liftCount > 0
        ? `RCC staircase with granite treads & SS railing + ${liftCount} residential passenger elevator unit with civil shaft`
        : quality === "luxury"
          ? "Cantilevered / dog-legged staircase with polished Italian marble treads & toughened glass railing"
          : "RCC waist-slab staircase with polished granite treads, ceramic risers & SS 304 safety railing",
  };

  /* ------------------------------------------------------------------ */
  /* 15. Balcony & Terrace Works                                        */
  /* ------------------------------------------------------------------ */
  const balconyCost = balconiesCount * (quality === "luxury" ? 48000 : 32000);
  const parapetAndTerraceCost = builtUpPerFloor * 38; // 3ft brick parapet wall + coping + drainage spouts
  const totalTerraceCost = round2((balconyCost + parapetAndTerraceCost) * locFactor);
  const cat15: StructuredCostCategory = {
    id: 15,
    code: "BALCONY_TERRACE",
    name: "Balcony & Terrace Works",
    group: "Superstructure & Shell",
    cost: totalTerraceCost,
    percent: 0,
    unitRate: round2(totalTerraceCost / builtUpPerFloor),
    unit: "sq.ft terrace",
    quantity: builtUpPerFloor,
    calculationBasis: `${balconiesCount} balcony sit-outs (${formatINR(balconyCost)}) + ${formatArea(builtUpPerFloor)} terrace parapet wall & coping (${formatINR(parapetAndTerraceCost)})`,
    specSummary:
      "Weather-resistant balcony tile paving, SS/glass balustrades, 3-ft masonry parapet wall with coping",
  };

  /* ------------------------------------------------------------------ */
  /* 16. Exterior Elevation & Facade                                    */
  /* ------------------------------------------------------------------ */
  let elevationRate = 30;
  let elevDesc = "Standard exterior paint grooves and surface styling";
  if (hasExteriorElevation || quality === "luxury" || quality === "premium") {
    elevationRate = quality === "luxury" ? 145 : 85;
    elevDesc =
      quality === "luxury"
        ? "Architectural 3D facade with natural stone cladding, exterior louvers, glass railings & facade lighting"
        : "Contemporary elevation with stone texture accents, grooves & weather-coat designer elements";
  }
  const elevationCost = round2(totalBuiltUp * elevationRate * locFactor);
  const cat16: StructuredCostCategory = {
    id: 16,
    code: "FACADE",
    name: "Exterior Elevation & Facade",
    group: "Architectural Finishes",
    cost: elevationCost,
    percent: 0,
    unitRate: Math.round(elevationRate * locFactor),
    unit: "sq.ft built-up",
    quantity: totalBuiltUp,
    calculationBasis: `${formatArea(totalBuiltUp)} × ₹${Math.round(elevationRate * locFactor)}/sq.ft front & side elevation treatment`,
    specSummary: elevDesc,
  };

  /* ------------------------------------------------------------------ */
  /* 17. Boundary Wall, Gate & Fencing                                  */
  /* ------------------------------------------------------------------ */
  let wallRunningFt = compoundWallLength;
  if (!wallRunningFt && hasCompoundWall && input.plotLength && input.plotWidth) {
    wallRunningFt = 2 * (input.plotLength + input.plotWidth);
  } else if (!wallRunningFt && hasCompoundWall) {
    wallRunningFt = 160;
  }
  const wallCost = hasCompoundWall ? wallRunningFt * 1250 : 0;
  const gateCost = hasMainGate ? 38000 : 0;
  const totalBoundary = round2((wallCost + gateCost) * locFactor);
  const cat17: StructuredCostCategory = {
    id: 17,
    code: "BOUNDARY_GATE",
    name: "Boundary Wall, Gate & Fencing",
    group: "Site & External",
    cost: totalBoundary,
    percent: 0,
    unitRate: wallRunningFt > 0 ? 1250 : 0,
    unit: "running ft",
    quantity: wallRunningFt,
    calculationBasis: hasCompoundWall
      ? `${wallRunningFt} R.ft 6-ft masonry boundary wall (₹${formatINR(wallCost)})${hasMainGate ? " + Designer MS entrance gate (₹38,000)" : ""}`
      : "Standard site perimeter marking",
    specSummary: hasCompoundWall
      ? "6-ft solid masonry boundary wall with plinth beam, column pillars & designer MS main entrance gate"
      : "Basic site demarcation line",
  };

  /* ------------------------------------------------------------------ */
  /* 18. Water Sump, Overhead Tank & Drainage                           */
  /* ------------------------------------------------------------------ */
  let sumpCost = hasWaterTank ? 65000 : 35000;
  if (hasBorewell) sumpCost += 120000;
  const sewerAndInspectionChambers = bathrooms * 6500 + 18000;
  const totalWaterUtility = round2((sumpCost + sewerAndInspectionChambers) * locFactor);
  const cat18: StructuredCostCategory = {
    id: 18,
    code: "WATER_DRAINAGE",
    name: "Water Sump, Overhead Tank & Drainage",
    group: "Services & Utilities",
    cost: totalWaterUtility,
    percent: 0,
    unitRate: round2(totalWaterUtility / totalBuiltUp),
    unit: "package",
    quantity: 1,
    calculationBasis: `Underground sump & overhead tank (${formatINR(sumpCost)})${hasBorewell ? " incl. Borewell" : ""} + sewer line chambers (${formatINR(sewerAndInspectionChambers)})`,
    specSummary:
      "Underground RCC waterproof sump (8,000 L), overhead triple-layer tank (1,500 L) & municipal sewer manholes",
  };

  /* ------------------------------------------------------------------ */
  /* 19. Rainwater Harvesting & Sustainability                          */
  /* ------------------------------------------------------------------ */
  const rwhCost = round2((35000 + builtUpPerFloor * 8) * locFactor);
  const cat19: StructuredCostCategory = {
    id: 19,
    code: "RWH_SUSTAIN",
    name: "Rainwater Harvesting & Sustainability",
    group: "Site & External",
    cost: rwhCost,
    percent: 0,
    unitRate: round2(rwhCost / builtUpPerFloor),
    unit: "system",
    quantity: 1,
    calculationBasis: `Rooftop catchments, PVC downspouts, first-flush filter & deep gravel percolation recharge pit`,
    specSummary:
      "Groundwater recharge percolation well with filtration chamber compliant with municipal mandates",
  };

  /* ------------------------------------------------------------------ */
  /* 20. Solar Power Provision                                          */
  /* ------------------------------------------------------------------ */
  const solarCost = hasSolar ? round2(185000 * locFactor) : 0;
  const cat20: StructuredCostCategory = {
    id: 20,
    code: "SOLAR_POWER",
    name: "Solar Power Provision",
    group: "Services & Utilities",
    cost: solarCost,
    percent: 0,
    unitRate: solarCost,
    unit: "system",
    quantity: hasSolar ? 1 : 0,
    calculationBasis: hasSolar
      ? "3 kW on-grid rooftop solar photovoltaic system (mono-PERC panels, hybrid inverter & net-metering)"
      : "Not selected (wiring conduit provision only)",
    specSummary: hasSolar
      ? "3 kW grid-tied solar PV with mounting structure, inverter, AC/DC DBs & bi-directional metering"
      : "Terrace conduit provision for future solar installation",
  };

  /* ------------------------------------------------------------------ */
  /* 21. Landscaping, Paving & Driveway                                 */
  /* ------------------------------------------------------------------ */
  const openPlotArea = Math.max(200, (input.plotArea || builtUpPerFloor * 1.5) - builtUpPerFloor);
  const pavedArea = Math.min(openPlotArea * 0.6, 900);
  const landscapeRate = quality === "luxury" ? 110 : 75;
  const parkingBayRate = quality === "luxury" ? 60000 : 45000;
  const parkingCost = parkingSpaces > 0 ? parkingSpaces * parkingBayRate : 0;
  const landscapeCost = round2((pavedArea * landscapeRate + parkingCost) * locFactor);
  const cat21: StructuredCostCategory = {
    id: 21,
    code: "LANDSCAPING",
    name:
      parkingSpaces > 0
        ? "Landscaping, Driveway & Covered Parking"
        : "Landscaping, Paving & Driveway",
    group: "Site & External",
    cost: landscapeCost,
    percent: 0,
    unitRate: round2(landscapeCost / Math.max(1, pavedArea)),
    unit: parkingSpaces > 0 ? "area & bays" : "sq.ft open area",
    quantity: Math.round(pavedArea),
    calculationBasis:
      parkingSpaces > 0
        ? `${formatArea(Math.round(pavedArea))} paving (${formatINR(pavedArea * landscapeRate * locFactor)}) + ${parkingSpaces} covered parking bay(s) (${formatINR(parkingCost * locFactor)})`
        : `${formatArea(Math.round(pavedArea))} setback & driveway × ₹${landscapeRate}/sq.ft (heavy paver blocks & turf)`,
    specSummary:
      parkingSpaces > 0
        ? `${parkingSpaces} dedicated covered parking bay(s) with cantilever structure & 60mm heavy-duty interlocking paver blocks for driveway`
        : "60mm heavy-duty interlocking concrete paver blocks for parking driveway, lawn borders & perimeter apron",
  };

  /* ------------------------------------------------------------------ */
  /* 22. Interior Finishes & Wardrobes                                  */
  /* ------------------------------------------------------------------ */
  let wardrobeCost = bedrooms * 18000;
  let wardDesc = "Basic bedroom niche joinery and utility shelving";
  if (hasInteriorWork || quality === "luxury" || quality === "premium") {
    const perBed = quality === "luxury" ? 95000 : 65000;
    wardrobeCost = bedrooms * perBed + livingRooms * 35000;
    wardDesc =
      quality === "luxury"
        ? "Designer floor-to-ceiling modular wardrobes in all bedrooms, TV wall paneling, vanity counters & shoe console"
        : "Full-height modular marine-ply wardrobes with laminate finish in all bedrooms and TV unit";
  }
  wardrobeCost = round2(wardrobeCost * locFactor);
  const cat22: StructuredCostCategory = {
    id: 22,
    code: "INTERIOR_JOINERY",
    name: "Interior Finishes & Wardrobes",
    group: "Architectural Finishes",
    cost: wardrobeCost,
    percent: 0,
    unitRate: round2(wardrobeCost / bedrooms),
    unit: "bedroom sets",
    quantity: bedrooms,
    calculationBasis: `${bedrooms} bedroom suites (${formatINR(wardrobeCost)}) modular carpentry woodwork`,
    specSummary: wardDesc,
  };

  /* ------------------------------------------------------------------ */
  /* 23. Labour & Equipment Charges                                     */
  /* ------------------------------------------------------------------ */
  // Masons, bar benders, carpenters, mixers, hoists, cuplock scaffolding
  const basePureLabourRate = quality === "luxury" ? 365 : quality === "premium" ? 320 : 285;
  const pureLabourRate = Math.round(basePureLabourRate * labourIndex * locFactor);
  const labourCost = round2(totalBuiltUp * pureLabourRate);
  const cat23: StructuredCostCategory = {
    id: 23,
    code: "LABOUR_EQUIP",
    name: "Labour & Equipment Charges",
    group: "Overhead & Professional",
    cost: labourCost,
    percent: 0,
    unitRate: pureLabourRate,
    unit: "sq.ft built-up",
    quantity: totalBuiltUp,
    calculationBasis: `${formatArea(totalBuiltUp)} × ₹${pureLabourRate}/sq.ft (Mason: ₹${labourRates.mason}/day, Helper: ₹${labourRates.helper}/day, Carpenter: ₹${labourRates.carpenter}/day)`,
    specSummary:
      "Skilled civil labor, steel fabricators, carpenters, mechanical concrete mixers, vibrators & MS staging scaffolding",
  };

  /* ------------------------------------------------------------------ */
  /* Direct Works Subtotal (Categories 1 through 23)                    */
  /* ------------------------------------------------------------------ */
  const directWorksList = [
    cat1,
    cat2,
    cat3,
    cat4,
    cat5,
    cat6,
    cat7,
    cat8,
    cat9,
    cat10,
    cat11,
    cat12,
    cat13,
    cat14,
    cat15,
    cat16,
    cat17,
    cat18,
    cat19,
    cat20,
    cat21,
    cat22,
    cat23,
  ];
  const directWorksSubtotal = directWorksList.reduce((sum, c) => sum + c.cost, 0);

  /* ------------------------------------------------------------------ */
  /* 24. Contractor Profit & Overhead                                   */
  /* ------------------------------------------------------------------ */
  // 10% on direct works for site management, storekeeper, insurance, tools
  const contractorMarginPercent = quality === "luxury" ? 0.11 : 0.095;
  const contractorCost = round2(directWorksSubtotal * contractorMarginPercent);
  const cat24: StructuredCostCategory = {
    id: 24,
    code: "CONTRACTOR_OVERHEAD",
    name: "Contractor Profit & Overhead",
    group: "Overhead & Professional",
    cost: contractorCost,
    percent: 0,
    unitRate: round2(contractorCost / totalBuiltUp),
    unit: "sq.ft built-up",
    quantity: totalBuiltUp,
    calculationBasis: `${(contractorMarginPercent * 100).toFixed(1)}% of Direct Works (Site supervision, storage, security & contractor margin)`,
    specSummary:
      "Full-time site supervisor, material storekeeping, site security, tools & tackles, electrical/water utilities during build",
  };

  /* ------------------------------------------------------------------ */
  /* 25. Architect / Engineering / Supervision Fee                      */
  /* ------------------------------------------------------------------ */
  const archRate = quality === "luxury" ? 75 : quality === "premium" ? 55 : 42;
  const archCost = round2(totalBuiltUp * archRate);
  const cat25: StructuredCostCategory = {
    id: 25,
    code: "ARCHITECT_FEE",
    name: "Architect / Engineering / Supervision Fee",
    group: "Overhead & Professional",
    cost: archCost,
    percent: 0,
    unitRate: archRate,
    unit: "sq.ft built-up",
    quantity: totalBuiltUp,
    calculationBasis: `${formatArea(totalBuiltUp)} × ₹${archRate}/sq.ft (architectural plans, 3D renders, structural calculations & site reviews)`,
    specSummary:
      "Detailed architectural drawings, structural engineering vetting, 3D elevation renders, MEP schematics & periodic engineer site visits",
  };

  /* ------------------------------------------------------------------ */
  /* 26. Contingency & Miscellaneous Reserve                            */
  /* ------------------------------------------------------------------ */
  // 4% buffer on subtotal
  const preContingencyTotal = directWorksSubtotal + contractorCost + archCost;
  const contingencyCost = round2(preContingencyTotal * 0.04);
  const cat26: StructuredCostCategory = {
    id: 26,
    code: "CONTINGENCY_RESERVE",
    name: "Contingency & Miscellaneous Reserve",
    group: "Overhead & Professional",
    cost: contingencyCost,
    percent: 0,
    unitRate: round2(contingencyCost / totalBuiltUp),
    unit: "sq.ft built-up",
    quantity: totalBuiltUp,
    calculationBasis: `4% reserve on overall project cost (${formatINR(preContingencyTotal)})`,
    specSummary:
      "Unforeseen site conditions, market commodity rate fluctuations, municipal testing fees and utility connection deposits",
  };

  const allCategories: StructuredCostCategory[] = [...directWorksList, cat24, cat25, cat26];
  const grandTotal = round2(allCategories.reduce((sum, c) => sum + c.cost, 0));

  // Update percentages
  for (const cat of allCategories) {
    cat.percent = grandTotal > 0 ? round2((cat.cost / grandTotal) * 100) : 0;
  }

  const costPerSqft = round2(grandTotal / totalBuiltUp);

  /* ------------------------------------------------------------------ */
  /* Subtotals by Group                                                 */
  /* ------------------------------------------------------------------ */
  const subtotals = {
    civilAndStructure: round2(cat1.cost + cat2.cost + cat3.cost + cat14.cost),
    finishesAndTrades: round2(
      cat4.cost +
        cat5.cost +
        cat6.cost +
        cat7.cost +
        cat8.cost +
        cat11.cost +
        cat12.cost +
        cat13.cost +
        cat15.cost +
        cat16.cost +
        cat22.cost,
    ),
    servicesAndMep: round2(cat9.cost + cat10.cost + cat18.cost + cat20.cost),
    siteAndExternal: round2(cat17.cost + cat19.cost + cat21.cost),
    indirectAndOverheads: round2(cat23.cost + cat24.cost + cat25.cost + cat26.cost),
    substructure: round2(cat1.cost + cat2.cost),
    superstructure: round2(cat3.cost + cat4.cost + cat5.cost + cat6.cost),
    architecturalFinishes: round2(
      cat7.cost +
        cat8.cost +
        cat11.cost +
        cat12.cost +
        cat13.cost +
        cat14.cost +
        cat15.cost +
        cat22.cost,
    ),
    servicesMEP: round2(cat9.cost + cat10.cost + cat18.cost + cat20.cost),
    externalAndSustainability: round2(cat16.cost + cat17.cost + cat19.cost + cat21.cost),
    contingency: cat26.cost,
  };

  /* ------------------------------------------------------------------ */
  /* Cost Drivers — "Why Your Estimate Changed"                         */
  /* ------------------------------------------------------------------ */
  const costDrivers: CostDriver[] = [
    {
      name: "Core Structural & Civil Shell",
      category: "Civil Framework",
      impactAmount: round2(cat2.cost + cat3.cost + cat4.cost),
      impactPercent: round2(((cat2.cost + cat3.cost + cat4.cost) / grandTotal) * 100),
      description: `Foundation, columns, beams, slabs and masonry walls for ${floors} floor(s) using ${isLoadBearing ? "load bearing masonry" : "framed RCC structure"}.`,
      type: "base",
    },
    {
      name: `Quality Tier Premium (${quality.toUpperCase()})`,
      category: "Material Grade",
      impactAmount: round2(grandTotal * (qMultiplier > 1 ? (qMultiplier - 1) / qMultiplier : 0)),
      impactPercent: round2((qMultiplier > 1 ? (qMultiplier - 1) / qMultiplier : 0) * 100),
      description:
        quality === "luxury"
          ? "Luxury grade imported finishes, Italian marble/hardwood, Kohler/Grohe fixtures, and bespoke millwork."
          : quality === "premium"
            ? "Premium grade 4×2 vitrified/granite, teak main door, UPVC windows, and Asian Royale finishes."
            : "Standard ISI specification materials with balanced cost-to-performance ratio.",
      type: "quality_tier",
    },
    {
      name: "Architectural Finishes & Joinery",
      category: "Interiors & Joinery",
      impactAmount: round2(
        cat7.cost + cat8.cost + cat11.cost + cat12.cost + cat13.cost + cat22.cost,
      ),
      impactPercent: round2(
        ((cat7.cost + cat8.cost + cat11.cost + cat12.cost + cat13.cost + cat22.cost) / grandTotal) *
          100,
      ),
      description: `Flooring (${flooringSpec || "Vitrified"}), doors/windows, modular kitchen (${formatINR(kitchenCost)}), false ceiling (${formatINR(falseCeilingCost)}) & bedroom wardrobes.`,
      type: "materials",
    },
    {
      name: "External Works & Specialized Add-ons",
      category: "External & Utilities",
      impactAmount: round2(cat16.cost + cat17.cost + cat18.cost + cat20.cost + cat21.cost),
      impactPercent: round2(
        ((cat16.cost + cat17.cost + cat18.cost + cat20.cost + cat21.cost) / grandTotal) * 100,
      ),
      description: `Includes boundary wall, main gate, water sump${hasSolar ? ", 3kW solar PV" : ""}${hasBorewell ? ", borewell" : ""}, and driveway paving.`,
      type: "inclusions",
    },
    {
      name: `Regional Market Factor (${locationInfo.city})`,
      category: "Location Index",
      impactAmount: round2(grandTotal * (locFactor - 1)),
      impactPercent: round2((locFactor - 1) * 100),
      description:
        locFactor === 1.0
          ? "Computed against National Indian baseline market prices."
          : locFactor > 1.0
            ? `${locationInfo.city} carries a +${Math.round((locFactor - 1) * 100)}% regional cost premium for materials and local labor.`
            : `${locationInfo.city} reflects a ${Math.round((locFactor - 1) * 100)}% regional adjustment compared to national metro averages.`,
      type: "regional_adjustment",
    },
    {
      name: "Overheads, Engineering & Contingency Reserve",
      category: "Professional & Contingency",
      impactAmount: round2(cat24.cost + cat25.cost + cat26.cost),
      impactPercent: round2(((cat24.cost + cat25.cost + cat26.cost) / grandTotal) * 100),
      description:
        "Supervision, contractor margins, architectural drawings, structural engineering, and statutory 4% contingency buffer.",
      type: "overheads",
    },
  ];

  /* ------------------------------------------------------------------ */
  /* Timeline Calculation                                               */
  /* ------------------------------------------------------------------ */
  const timeline = computeConstructionTimeline({
    totalBuiltUpArea: totalBuiltUp,
    floors,
    quality,
    hasBasement,
    hasLift,
    hasSolar,
    hasFalseCeiling,
    hasModularKitchen,
    hasCompoundWall,
    hasExteriorElevation,
    hasLandscaping: true,
  });

  /* ------------------------------------------------------------------ */
  /* Executive Summary Card Data                                        */
  /* ------------------------------------------------------------------ */
  const executiveSummary: ExecutiveSummary = {
    totalCostFormatted: formatINR(grandTotal),
    totalCostLakhsCrores: formatINRInWords(grandTotal),
    costPerSqftFormatted: `${formatINR(costPerSqft)} / sq.ft`,
    totalAreaFormatted: `${formatArea(totalBuiltUp)} (${floors} Floor${floors > 1 ? "s" : ""})`,
    durationFormatted: timeline.displayDuration,
    structuralFrame: isLoadBearing ? "Load Bearing Masonry" : "Framed RCC Structure (IS 456)",
    qualityTier: `${quality.charAt(0).toUpperCase() + quality.slice(1)} Quality Standard`,
    locationLabel: locationInfo.city || "National Average",
    keySpecs: [
      isLoadBearing ? "Load Bearing Brick Walls" : "Framed RCC Structure (M20/M25)",
      flooringSpec ||
        (quality === "luxury" ? "Italian Marble & Hardwood" : "Vitrified Tiles (4×2)"),
      doorsWindowsSpec || "Teak Main Door + UPVC Windows",
      hasModularKitchen ? "Modular Factory Kitchen" : "Granite Kitchen Platform",
      hasFalseCeiling ? "Saint-Gobain Gypsum False Ceiling" : "POP Border Finish",
      hasSolar ? "3 kW Rooftop Solar PV" : "Solar Conduit Provision",
      hasCompoundWall ? "Solid Masonry Boundary Wall & Gate" : "Perimeter Demarcation",
    ],
  };

  return {
    categories: allCategories,
    totalCost: grandTotal,
    costPerSqft,
    effectiveCostPerSqft: costPerSqft,
    costDrivers,
    timeline,
    executiveSummary,
    subtotals,
  };
}
