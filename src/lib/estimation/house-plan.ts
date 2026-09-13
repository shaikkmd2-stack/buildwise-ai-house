/**
 * BUILDWISE AI — Smart House Planner data layer.
 *
 * Pure data + validation for the house planning inputs (building structure,
 * rooms and additional features). No React, no DOM. Everything is derived from
 * the values passed in; nothing is pre-filled and nothing is assumed.
 */

/* ------------------------------------------------------------------ */
/* Rooms                                                               */
/* ------------------------------------------------------------------ */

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
  /** Sensible upper bound used only to catch impossible counts. */
  max: number;
}

export const ROOM_DEFINITIONS: RoomDefinition[] = [
  { id: "bedrooms", label: "Bedrooms", max: 30 },
  { id: "bathrooms", label: "Bathrooms", max: 30 },
  { id: "kitchens", label: "Kitchens", max: 10 },
  { id: "livingRooms", label: "Living rooms", max: 10 },
  { id: "diningRooms", label: "Dining rooms", max: 10 },
  { id: "guestRooms", label: "Guest rooms", max: 15 },
  { id: "poojaRooms", label: "Pooja rooms", max: 5 },
  { id: "studyRooms", label: "Study rooms", max: 10 },
  { id: "storeRooms", label: "Store rooms", max: 10 },
  { id: "utilityRooms", label: "Utility / laundry rooms", max: 10 },
  { id: "balconies", label: "Balconies", max: 20 },
];

/* ------------------------------------------------------------------ */
/* Additional features                                                 */
/* ------------------------------------------------------------------ */

export type FeatureId =
  | "modularKitchen"
  | "premiumFlooring"
  | "falseCeiling"
  | "interiorWork"
  | "exteriorWork"
  | "electricalWork"
  | "plumbingWork"
  | "solarSystem"
  | "waterTank"
  | "borewell"
  | "compoundWall"
  | "mainGate";

export interface FeatureDefinition {
  id: FeatureId;
  label: string;
  description: string;
}

export const FEATURE_DEFINITIONS: FeatureDefinition[] = [
  {
    id: "modularKitchen",
    label: "Modular kitchen",
    description: "Factory-made cabinetry and fittings.",
  },
  {
    id: "premiumFlooring",
    label: "Premium flooring",
    description: "Vitrified, marble or equivalent.",
  },
  {
    id: "falseCeiling",
    label: "False ceiling",
    description: "Gypsum or POP ceiling work.",
  },
  {
    id: "interiorWork",
    label: "Interior work",
    description: "Wardrobes, panelling, furnishing.",
  },
  {
    id: "exteriorWork",
    label: "Exterior work",
    description: "Elevation, cladding, external finishes.",
  },
  {
    id: "electricalWork",
    label: "Electrical work",
    description: "Wiring, points, DB and fittings.",
  },
  {
    id: "plumbingWork",
    label: "Plumbing work",
    description: "Pipes, fixtures and sanitary ware.",
  },
  {
    id: "solarSystem",
    label: "Solar system",
    description: "Rooftop solar panels and inverter.",
  },
  { id: "waterTank", label: "Water tank", description: "Overhead or sump tank." },
  { id: "borewell", label: "Borewell", description: "Bore drilling and pump." },
  {
    id: "compoundWall",
    label: "Compound wall",
    description: "Boundary wall around the plot.",
  },
  { id: "mainGate", label: "Main gate", description: "Entrance gate and frame." },
];

/* ------------------------------------------------------------------ */
/* Form state                                                          */
/* ------------------------------------------------------------------ */

export type PlotShape = "rectangular" | "square" | "irregular" | "";

export type FacingDirection =
  | "north"
  | "south"
  | "east"
  | "west"
  | "north_east"
  | "north_west"
  | "south_east"
  | "south_west"
  | "";

export type ConstructionType = "framed" | "load_bearing" | "";

export interface MaterialPreferences {
  flooring?: string;
  doorsWindows?: string;
  paintFinishing?: string;
  electrical?: string;
  plumbing?: string;
  cementType?: string;
  steelGrade?: string;
  sandType?: string;
  brickType?: string;
  kitchenType?: string;
  falseCeilingType?: string;
}

export type YesNo = "yes" | "no" | "";

export interface HousePlanValues {
  plotShape?: PlotShape;
  facing?: FacingDirection;
  constructionType?: ConstructionType;
  materialPreferences?: MaterialPreferences;
  notes?: string;
  floors: string;
  builtUpAreaPerFloor?: string;
  totalBuiltUpArea?: string;
  basement: YesNo;
  staircase: YesNo;
  staircaseCount: string;
  staircaseStepsRequired?: string;
  internalStaircase?: YesNo;
  internalStaircaseCount?: string;
  externalStaircase?: YesNo;
  externalStaircaseCount?: string;
  lift: YesNo;
  liftCount?: string;
  parkingSpaces: string;
  balconiesCount?: string;
  compoundWallLength?: string;
  rooms: Record<RoomId, string>;
  roomDistribution?: Partial<Record<RoomId, number[]>>;
  features: FeatureId[];
}

function blankRooms(): Record<RoomId, string> {
  return ROOM_DEFINITIONS.reduce(
    (acc, room) => {
      acc[room.id] = "";
      return acc;
    },
    {} as Record<RoomId, string>,
  );
}

export const BLANK_HOUSE_PLAN: HousePlanValues = {
  plotShape: "",
  facing: "",
  constructionType: "",
  notes: "",
  materialPreferences: {
    flooring: "",
    doorsWindows: "",
    paintFinishing: "",
    electrical: "",
    plumbing: "",
  },
  floors: "1",
  builtUpAreaPerFloor: "",
  totalBuiltUpArea: "",
  basement: "",
  staircase: "no",
  staircaseCount: "0",
  staircaseStepsRequired: "0",
  internalStaircase: "no",
  internalStaircaseCount: "0",
  externalStaircase: "no",
  externalStaircaseCount: "0",
  lift: "no",
  liftCount: "0",
  parkingSpaces: "0",
  balconiesCount: "0",
  compoundWallLength: "",
  rooms: blankRooms(),
  roomDistribution: {},
  features: [],
};

export function createBlankHousePlan(): HousePlanValues {
  return {
    ...BLANK_HOUSE_PLAN,
    materialPreferences: {
      flooring: "",
      doorsWindows: "",
      paintFinishing: "",
      electrical: "",
      plumbing: "",
    },
    rooms: blankRooms(),
    roomDistribution: {},
    features: [],
  };
}

export type HousePlanErrorKey =
  | "floors"
  | "basement"
  | "staircase"
  | "staircaseCount"
  | "staircaseStepsRequired"
  | "internalStaircaseCount"
  | "externalStaircaseCount"
  | "lift"
  | "liftCount"
  | "parkingSpaces"
  | "balconiesCount"
  | FeatureId
  | RoomId;

export type HousePlanErrors = Partial<Record<HousePlanErrorKey, string>>;

/* ------------------------------------------------------------------ */
/* Room Distribution Helpers                                          */
/* ------------------------------------------------------------------ */

export function getFloorName(floorIndex: number): string {
  if (floorIndex === 0) return "Ground Floor";
  if (floorIndex === 1) return "First Floor";
  if (floorIndex === 2) return "Second Floor";
  if (floorIndex === 3) return "Third Floor";
  return `Floor ${floorIndex + 1}`;
}

/**
 * Distribute room count across floors from Ground up to Floor N.
 * E.g., 5 bedrooms across 3 floors: [2, 2, 1].
 */
export function autoDistributeRooms(roomId: RoomId, total: number, numFloors: number): number[] {
  const floors = Math.max(1, numFloors);
  if (total <= 0) return new Array(floors).fill(0);

  // Specific room layout preferences:
  // Kitchens and Pooja rooms prefer Ground Floor
  if (roomId === "kitchens" || roomId === "poojaRooms" || roomId === "diningRooms") {
    const res = new Array(floors).fill(0);
    res[0] = Math.min(total, 1);
    let remaining = total - res[0];
    let f = 1;
    while (remaining > 0 && f < floors) {
      res[f] += 1;
      remaining--;
      f++;
    }
    if (remaining > 0) res[0] += remaining;
    return res;
  }

  // Living rooms prefer Ground Floor
  if (roomId === "livingRooms") {
    const res = new Array(floors).fill(0);
    res[0] = 1;
    let rem = total - 1;
    for (let f = 1; f < floors && rem > 0; f++) {
      res[f] = 1;
      rem--;
    }
    if (rem > 0) res[0] += rem;
    return res;
  }

  // General rooms: even distribution
  const base = Math.floor(total / floors);
  const remainder = total % floors;
  const result = new Array(floors).fill(base);
  for (let i = 0; i < remainder; i++) {
    result[i] += 1;
  }
  return result;
}

export function validateFloorDistribution(
  totalCount: number,
  distribution: number[],
): { valid: boolean; sum: number } {
  const sum = (distribution || []).reduce((acc, n) => acc + (Number(n) || 0), 0);
  return { valid: sum === totalCount, sum };
}

/* ------------------------------------------------------------------ */
/* Validation                                                          */
/* ------------------------------------------------------------------ */

function validateCount(
  raw: string | undefined,
  label: string,
  opts: { required?: boolean; min?: number; max: number },
): string | null {
  const trimmed = (raw ?? "").trim();
  if (trimmed === "") {
    return opts.required ? `Please enter the number of ${label.toLowerCase()}.` : null;
  }
  const value = Number(trimmed);
  if (!Number.isFinite(value)) {
    return `${label} should be a number, for example 2.`;
  }
  if (value < 0) return `${label} cannot be negative.`;
  if (!Number.isInteger(value)) return `${label} should be a whole number.`;
  if (opts.min !== undefined && value < opts.min) {
    return `${label} must be at least ${opts.min}.`;
  }
  if (value > opts.max) {
    return `${label} looks too high. Please check the value (maximum ${opts.max}).`;
  }
  return null;
}

export function validateHousePlan(values: HousePlanValues): HousePlanErrors {
  const errors: HousePlanErrors = {};

  const floors = validateCount(values.floors, "Number of floors", {
    required: true,
    min: 1,
    max: 20,
  });
  if (floors) errors.floors = floors;

  if (values.basement === "") errors.basement = "Please choose Yes or No.";
  if (values.staircase === "") errors.staircase = "Please choose Yes or No.";
  if (values.lift === "") errors.lift = "Please choose Yes or No.";

  if (values.staircase === "yes") {
    const count = validateCount(values.staircaseCount, "Number of staircases", {
      required: false,
      min: 0,
      max: 10,
    });
    if (count) errors.staircaseCount = count;
  }

  const parking = validateCount(values.parkingSpaces, "Parking spaces", {
    max: 30,
  });
  if (parking) errors.parkingSpaces = parking;

  for (const room of ROOM_DEFINITIONS) {
    const message = validateCount(values.rooms[room.id], room.label, {
      max: room.max,
    });
    if (message) errors[room.id] = message;
  }

  const bedrooms = toCount(values.rooms.bedrooms);
  const bathrooms = toCount(values.rooms.bathrooms);
  const kitchens = toCount(values.rooms.kitchens);

  if (!errors.bedrooms && !errors.bathrooms && bedrooms > 0 && bathrooms === 0) {
    errors.bathrooms = "A house with bedrooms needs at least one bathroom.";
  }
  if (!errors.bedrooms && !errors.kitchens && bedrooms > 0 && kitchens === 0) {
    errors.kitchens = "A house with bedrooms needs at least one kitchen.";
  }

  return errors;
}

export function toCount(raw: string | number | undefined | null): number {
  if (raw === undefined || raw === null) return 0;
  const value = Number(String(raw).trim());
  return Number.isFinite(value) && value >= 0 ? Math.round(value) : 0;
}

/* ------------------------------------------------------------------ */
/* Snapshot used by the results dashboard                              */
/* ------------------------------------------------------------------ */

export interface HousePlanSnapshot {
  plotShape?: PlotShape;
  facing?: FacingDirection;
  constructionType?: ConstructionType;
  materialPreferences?: MaterialPreferences;
  notes?: string;
  floors: number;
  builtUpAreaPerFloor?: number;
  totalBuiltUpArea?: number;
  basement: boolean;
  staircase: boolean;
  staircaseCount: number;
  staircaseStepsRequired: number;
  internalStaircaseCount: number;
  externalStaircaseCount: number;
  lift: boolean;
  liftCount: number;
  parkingSpaces: number;
  balconiesCount: number;
  compoundWallLength: number;
  rooms: { id: RoomId; label: string; count: number }[];
  roomDistribution: Record<RoomId, number[]>;
  totalRooms: number;
  features: { id: FeatureId; label: string }[];
  capturedAt: number;
}

export function snapshotHousePlan(values: HousePlanValues): HousePlanSnapshot {
  const floors = Math.max(1, toCount(values.floors));
  const rooms = ROOM_DEFINITIONS.map((room) => ({
    id: room.id,
    label: room.label,
    count: toCount(values.rooms[room.id]),
  }));

  const roomDistribution: Record<RoomId, number[]> = {} as Record<RoomId, number[]>;
  for (const room of ROOM_DEFINITIONS) {
    const userDist = values.roomDistribution?.[room.id];
    const total = toCount(values.rooms[room.id]);
    if (userDist && userDist.length === floors && userDist.reduce((a, b) => a + b, 0) === total) {
      roomDistribution[room.id] = userDist;
    } else {
      roomDistribution[room.id] = autoDistributeRooms(room.id, total, floors);
    }
  }

  const internalCount = toCount(values.internalStaircaseCount || values.staircaseCount);
  const externalCount = toCount(values.externalStaircaseCount);

  return {
    plotShape: values.plotShape || "rectangular",
    facing: values.facing || "east",
    constructionType: values.constructionType || "framed",
    materialPreferences: values.materialPreferences,
    notes: values.notes || "",
    floors,
    builtUpAreaPerFloor: values.builtUpAreaPerFloor
      ? Number(values.builtUpAreaPerFloor)
      : undefined,
    totalBuiltUpArea: values.totalBuiltUpArea ? Number(values.totalBuiltUpArea) : undefined,
    basement: values.basement === "yes",
    staircase: values.staircase === "yes" || internalCount > 0,
    staircaseCount: internalCount + externalCount,
    staircaseStepsRequired: Math.max(0, toCount(values.staircaseStepsRequired || "0")),
    internalStaircaseCount: internalCount,
    externalStaircaseCount: externalCount,
    lift: values.lift === "yes" || toCount(values.liftCount) > 0,
    liftCount: toCount(values.liftCount || (values.lift === "yes" ? "1" : "0")),
    parkingSpaces: toCount(values.parkingSpaces),
    balconiesCount: toCount(values.balconiesCount || values.rooms.balconies),
    compoundWallLength: toCount(values.compoundWallLength),
    rooms,
    roomDistribution,
    totalRooms: rooms.reduce((sum, r) => sum + r.count, 0),
    features: values.features.map((id) => ({
      id,
      label: FEATURE_DEFINITIONS.find((f) => f.id === id)?.label ?? id,
    })),
    capturedAt: Date.now(),
  };
}

/* ------------------------------------------------------------------ */
/* Built-up area estimation, explained before it runs                  */
/* ------------------------------------------------------------------ */

export const BUILT_UP_ESTIMATION_EXPLANATION =
  "Estimating uses a common Indian residential planning assumption: about 60% of the plot area is built upon per floor, after setbacks and open space, multiplied by the number of floors you entered. It is only an indicative starting point — the value stays fully editable and is never filled in unless you press the button.";

/**
 * Indicative built-up area = Plot Area × 0.6 × floors.
 * Called only from the explicit "Estimate My Built-up Area" action.
 */
export function estimateBuiltUpFromPlan(plotArea: number, floors: number): number {
  const usableFloors = floors > 0 ? floors : 1;
  return Math.round(plotArea * 0.6 * usableFloors * 100) / 100;
}

/* ------------------------------------------------------------------ */
/* Demo example — loaded ONLY when the user presses the button         */
/* ------------------------------------------------------------------ */

export interface DemoExample {
  plotLength: string;
  plotWidth: string;
  builtUpArea: string;
  quality: "standard";
  costPerSqft: string;
  targetBudget: string;
  plan: HousePlanValues;
}

export function buildDemoExample(): DemoExample {
  const rooms = blankRooms();
  rooms.bedrooms = "3";
  rooms.bathrooms = "3";
  rooms.kitchens = "1";
  rooms.livingRooms = "1";
  rooms.diningRooms = "1";
  rooms.guestRooms = "1";
  rooms.poojaRooms = "1";
  rooms.studyRooms = "1";
  rooms.storeRooms = "1";
  rooms.utilityRooms = "1";
  rooms.balconies = "2";

  return {
    plotLength: "40",
    plotWidth: "30",
    builtUpArea: "1800",
    quality: "standard",
    costPerSqft: "1800",
    targetBudget: "3500000",
    plan: {
      plotShape: "rectangular",
      facing: "east",
      constructionType: "framed",
      notes: "High quality RCC structure with aesthetic elevation",
      materialPreferences: {
        flooring: "Vitrified Tiles (4x2)",
        doorsWindows: "Teak Main Door + UPVC Windows",
        paintFinishing: "Premium Acrylic Emulsion",
        electrical: "Concealed Copper + Modular Switches",
        plumbing: "CPVC Lines + Premium Sanitaryware",
      },
      floors: "2",
      basement: "no",
      staircase: "yes",
      staircaseCount: "1",
      lift: "no",
      parkingSpaces: "2",
      rooms,
      features: [
        "modularKitchen",
        "electricalWork",
        "plumbingWork",
        "waterTank",
        "compoundWall",
        "mainGate",
      ],
    },
  };
}

/* ------------------------------------------------------------------ */
/* Progress indicator                                                  */
/* ------------------------------------------------------------------ */

export type PlannerStepId = "plot" | "building" | "rooms" | "features" | "quality" | "budget";

export const PLANNER_STEPS: {
  id: PlannerStepId;
  label: string;
  shortLabel: string;
  description: string;
}[] = [
  {
    id: "plot",
    label: "Plot Details",
    shortLabel: "Plot",
    description: "Dimensions & site location",
  },
  {
    id: "building",
    label: "Building Details",
    shortLabel: "Building",
    description: "Built-up area & floor specs",
  },
  {
    id: "rooms",
    label: "Room Inventory",
    shortLabel: "Rooms",
    description: "Bedrooms, living, baths & more",
  },
  {
    id: "features",
    label: "Features & Utilities",
    shortLabel: "Features",
    description: "Parking, balcony, lift & yard",
  },
  {
    id: "quality",
    label: "Quality & Materials",
    shortLabel: "Quality",
    description: "Finishes, tiers & specs",
  },
  {
    id: "budget",
    label: "Budget & Estimate",
    shortLabel: "Budget",
    description: "Target budget & rate selection",
  },
];
