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

export type YesNo = "yes" | "no" | "";

export interface HousePlanValues {
  floors: string;
  basement: YesNo;
  staircase: YesNo;
  staircaseCount: string;
  lift: YesNo;
  parkingSpaces: string;
  rooms: Record<RoomId, string>;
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
  floors: "",
  basement: "",
  staircase: "",
  staircaseCount: "",
  lift: "",
  parkingSpaces: "",
  rooms: blankRooms(),
  features: [],
};

export function createBlankHousePlan(): HousePlanValues {
  return { ...BLANK_HOUSE_PLAN, rooms: blankRooms(), features: [] };
}

export type HousePlanErrorKey =
  | "floors"
  | "basement"
  | "staircase"
  | "staircaseCount"
  | "lift"
  | "parkingSpaces"
  | FeatureId
  | RoomId;

export type HousePlanErrors = Partial<Record<HousePlanErrorKey, string>>;

/* ------------------------------------------------------------------ */
/* Validation                                                          */
/* ------------------------------------------------------------------ */

function validateCount(
  raw: string,
  label: string,
  opts: { required?: boolean; min?: number; max: number },
): string | null {
  const trimmed = raw.trim();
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
      required: true,
      min: 1,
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

export function toCount(raw: string): number {
  const value = Number(raw.trim());
  return Number.isFinite(value) && value > 0 ? Math.round(value) : 0;
}

/* ------------------------------------------------------------------ */
/* Snapshot used by the results dashboard                              */
/* ------------------------------------------------------------------ */

export interface HousePlanSnapshot {
  floors: number;
  basement: boolean;
  staircase: boolean;
  staircaseCount: number;
  lift: boolean;
  parkingSpaces: number;
  rooms: { id: RoomId; label: string; count: number }[];
  totalRooms: number;
  features: { id: FeatureId; label: string }[];
  capturedAt: number;
}

export function snapshotHousePlan(values: HousePlanValues): HousePlanSnapshot {
  const rooms = ROOM_DEFINITIONS.map((room) => ({
    id: room.id,
    label: room.label,
    count: toCount(values.rooms[room.id]),
  }));
  return {
    floors: toCount(values.floors),
    basement: values.basement === "yes",
    staircase: values.staircase === "yes",
    staircaseCount:
      values.staircase === "yes" ? toCount(values.staircaseCount) : 0,
    lift: values.lift === "yes",
    parkingSpaces: toCount(values.parkingSpaces),
    rooms,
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
export function estimateBuiltUpFromPlan(
  plotArea: number,
  floors: number,
): number {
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

export type PlannerStepId =
  | "plot"
  | "building"
  | "rooms"
  | "quality"
  | "features"
  | "budget";

export const PLANNER_STEPS: { id: PlannerStepId; label: string }[] = [
  { id: "plot", label: "Plot" },
  { id: "building", label: "Building" },
  { id: "rooms", label: "Rooms" },
  { id: "quality", label: "Quality" },
  { id: "features", label: "Features" },
  { id: "budget", label: "Budget" },
];
