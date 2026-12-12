import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Bath,
  BedDouble,
  Boxes,
  Building,
  Building2,
  Calculator,
  Car,
  Check,
  CheckCircle2,
  ChevronDown,
  Compass,
  FileSpreadsheet,
  Grid3X3,
  Hammer,
  HelpCircle,
  Home,
  Info,
  Layers,
  MapPin,
  Maximize2,
  Minus,
  Paintbrush,
  Plus,
  RotateCcw,
  Ruler,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trees,
  Utensils,
  Wand2,
  Zap,
} from "lucide-react";
import { useMemo, useState } from "react";
import { SiteShell } from "@/components/site-shell";
import { LocationSearch } from "@/components/location/location-search";
import { BlueprintPreview } from "@/components/planner/blueprint-preview";
import { StageBreakdownCard } from "@/components/planner/stage-breakdown-card";
import { StepIndicator } from "@/components/planner/step-indicator";
import { CleanNumericInput, CleanStepper } from "@/components/clean-numeric-input";
import { FloorRoomMatrix } from "@/components/floor-room-matrix";
import {
  BLANK_FORM,
  BUILT_UP_COVERAGE_FACTOR,
  QUALITY_OPTIONS,
  calculateEstimate,
  computePlotArea,
  estimateBuiltUpArea,
  formatArea,
  formatINR,
  formatNumber,
  parseNumber,
  type CalculatorField,
  type CalculatorFormValues,
  type FieldErrors,
  type QualityTier,
} from "@/lib/estimation/calculator";
import { ESTIMATE_DISCLAIMER } from "@/lib/estimation/foundation";
import {
  DETAILED_METHOD_NOTE,
  QUICK_METHOD_NOTE,
  computeDetailedEstimate,
  simulatePriceImpact,
  validateDetailedForm,
  type DetailedFieldErrors,
  type DetailedResult,
  type EstimationMethod,
} from "@/lib/estimation/detailed";
import {
  LOCATIONS,
  MATERIALS,
  MATERIALS_DISCLAIMER,
  RATE_UNAVAILABLE_MESSAGE,
  getLocation,
  resolveRate,
  type MaterialId,
} from "@/lib/estimation/materials";
import {
  QUANTITY_COEFFICIENTS,
  QUANTITY_ENGINE_NOTE,
  resolveQuantity,
} from "@/lib/estimation/quantities";
import {
  clearManualQuantity,
  resetSession,
  setCalculationResult,
  setDetailedResult,
  setHousePlan,
  setLocationId,
  setSelectedLocation,
  setManualQuantity,
  useCustomRates,
  useLocationId,
  useSelectedLocation,
  useManualQuantities,
} from "@/lib/estimation/store";
import {
  BUILT_UP_ESTIMATION_EXPLANATION,
  FEATURE_DEFINITIONS,
  PLANNER_STEPS,
  ROOM_DEFINITIONS,
  buildDemoExample,
  createBlankHousePlan,
  estimateBuiltUpFromPlan,
  snapshotHousePlan,
  toCount,
  validateHousePlan,
  type ConstructionType,
  type FacingDirection,
  type FeatureId,
  type HousePlanErrors,
  type HousePlanValues,
  type PlannerStepId,
  type PlotShape,
  type RoomId,
} from "@/lib/estimation/house-plan";

export const Route = createFileRoute("/planner")({
  head: () => ({
    meta: [
      { title: "Architectural House Planner | BUILDWISE AI" },
      {
        name: "description",
        content:
          "Professional architectural house planner and preliminary cost estimation dashboard. Plan Plot, Building, Rooms, Features, Materials & Budget.",
      },
      { property: "og:title", content: "Architectural House Planner | BUILDWISE AI" },
      {
        property: "og:description",
        content:
          "Plan smart and build better with architectural blueprints, stage breakdowns, and verified cost estimation.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: PlannerPage,
});

const STANDARD_PLOT_PRESETS = [
  { label: "30 × 40", length: "40", width: "30", area: "1,200 sq.ft", type: "Standard" },
  { label: "30 × 50", length: "50", width: "30", area: "1,500 sq.ft", type: "Spacious" },
  { label: "40 × 60", length: "60", width: "40", area: "2,400 sq.ft", type: "Villa" },
  { label: "50 × 80", length: "80", width: "50", area: "4,000 sq.ft", type: "Estate" },
];

const FACING_OPTIONS: { id: FacingDirection; label: string; angle: string }[] = [
  { id: "east", label: "East (Vastu Preferred)", angle: "90°" },
  { id: "north", label: "North (Vastu Preferred)", angle: "0°" },
  { id: "north_east", label: "North-East (Ishanya)", angle: "45°" },
  { id: "west", label: "West", angle: "270°" },
  { id: "south", label: "South", angle: "180°" },
  { id: "south_east", label: "South-East (Agneya)", angle: "135°" },
  { id: "north_west", label: "North-West (Vayavya)", angle: "315°" },
  { id: "south_west", label: "South-West (Nairutya)", angle: "225°" },
];

const PLOT_SHAPES: { id: PlotShape; label: string; desc: string }[] = [
  { id: "rectangular", label: "Rectangular", desc: "Uniform width and depth" },
  { id: "square", label: "Square", desc: "Equal sides on all directions" },
  { id: "irregular", label: "Irregular", desc: "Non-standard angles or corners" },
];

const FLOOR_PRESETS = [
  { count: "1", label: "Ground Only", badge: "1 Floor" },
  { count: "2", label: "Ground + 1 Floor", badge: "G + 1 (2 Floors)" },
  { count: "3", label: "Ground + 2 Floors", badge: "G + 2 (3 Floors)" },
  { count: "4", label: "Ground + 3 Floors", badge: "G + 3 (4 Floors)" },
];

const CONSTRUCTION_TYPES: { id: ConstructionType; label: string; desc: string; tag: string }[] = [
  {
    id: "framed",
    label: "Framed Structure (RCC)",
    desc: "Reinforced cement concrete columns, beams and footings. Recommended for multi-floor homes, seismic resilience and flexible layout.",
    tag: "Standard Modern Engineering",
  },
  {
    id: "load_bearing",
    label: "Load Bearing Masonry",
    desc: "Thick brick walls support roof slabs directly without reinforced columns. Suited for G or G+1 single-family traditional construction.",
    tag: "Traditional Method",
  },
];

const MATERIAL_SPEC_OPTIONS = {
  flooring: [
    "Vitrified Tiles (2×2 / 4×2)",
    "Polished Granite & Marble",
    "Italian Marble & Wooden Finish",
    "Standard Ceramic & Kota Stone",
  ],
  doorsWindows: [
    "Teak Wood Main Door + UPVC Windows",
    "Engineered Flush Doors + Aluminium Windows",
    "Solid Hardwood Doors + Double Glazed Windows",
  ],
  paintFinishing: [
    "Premium Acrylic Emulsion (Asian Royale / Berger)",
    "Standard Plastic Emulsion + Putty",
    "Luxury Silk / Velvet Sheen & Textured Elevation",
  ],
  electrical: [
    "Concealed Copper FRLS + Modular Switches (Anchor / Legrand)",
    "Smart Automation & Multi-Tier DBs (Schneider / Havells)",
    "Standard ISI Conduits & Basic Modular Plates",
  ],
  plumbing: [
    "CPVC Concealed Lines + Premium Sanitaryware (Jaquar / Kohler)",
    "Standard PVC / CPVC + Standard Fittings (Cera / Parryware)",
    "Diverter Systems, Concealed Cisterns & Grohe Brassware",
  ],
};

function PlannerPage() {
  const navigate = useNavigate();
  const locationId = useLocationId();
  const selectedLocation = useSelectedLocation();
  const customRates = useCustomRates();
  const manualQuantities = useManualQuantities();

  const [currentStep, setCurrentStep] = useState<PlannerStepId>("plot");
  const [completedSteps, setCompletedSteps] = useState<Set<PlannerStepId>>(new Set());

  const [method, setMethod] = useState<EstimationMethod>("quick");
  const [values, setValues] = useState<CalculatorFormValues>({ ...BLANK_FORM });
  const [errors, setErrors] = useState<FieldErrors & DetailedFieldErrors>({});
  const [builtUpWasEstimated, setBuiltUpWasEstimated] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [qtyDrafts, setQtyDrafts] = useState<Partial<Record<MaterialId, string>>>({});
  const [showAssumptions, setShowAssumptions] = useState(false);
  const [preview, setPreview] = useState<DetailedResult | null>(null);
  const [simMaterial, setSimMaterial] = useState<MaterialId | "">("");
  const [simRate, setSimRate] = useState("");
  const [plan, setPlan] = useState<HousePlanValues>(() => createBlankHousePlan());
  const [planErrors, setPlanErrors] = useState<HousePlanErrors>({});
  const [builtUpMode, setBuiltUpMode] = useState<"known" | "estimate" | "">("");

  // Plot Area = Length × Width
  const plotArea = useMemo(
    () => computePlotArea(parseNumber(values.plotLength), parseNumber(values.plotWidth)),
    [values.plotLength, values.plotWidth],
  );

  const builtUpNumber = parseNumber(values.builtUpArea);
  const floorsCount = Math.max(1, toCount(plan.floors || values.floors || "1"));

  function setField(field: CalculatorField, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    if (field === "builtUpArea") setBuiltUpWasEstimated(false);
    setNotice(null);
    setPreview(null);
  }

  function handleSetPerFloorArea(perFloorStr: string) {
    const perFloor = parseNumber(perFloorStr);
    const floors = Math.max(1, toCount(plan.floors || values.floors || "1"));
    const total = perFloor !== null && perFloor > 0 ? String(Math.round(perFloor * floors)) : "";
    setValues((prev) => ({
      ...prev,
      builtUpAreaPerFloor: perFloorStr,
      builtUpArea: total,
    }));
    setPlan((prev) => ({
      ...prev,
      builtUpAreaPerFloor: perFloorStr,
      totalBuiltUpArea: total,
    }));
    setBuiltUpWasEstimated(false);
    setErrors((prev) => {
      const next = { ...prev };
      delete next.builtUpArea;
      delete next.builtUpAreaPerFloor;
      return next;
    });
    setNotice(null);
    setPreview(null);
  }

  function handleSetTotalBuiltUp(totalStr: string) {
    const total = parseNumber(totalStr);
    const floors = Math.max(1, toCount(plan.floors || values.floors || "1"));
    const perFloor = total !== null && total > 0 ? String(Math.round(total / floors)) : "";
    setValues((prev) => ({
      ...prev,
      builtUpArea: totalStr,
      builtUpAreaPerFloor: perFloor,
    }));
    setPlan((prev) => ({
      ...prev,
      totalBuiltUpArea: totalStr,
      builtUpAreaPerFloor: perFloor,
    }));
    setBuiltUpWasEstimated(false);
    setErrors((prev) => {
      const next = { ...prev };
      delete next.builtUpArea;
      delete next.builtUpAreaPerFloor;
      return next;
    });
    setNotice(null);
    setPreview(null);
  }

  function handleSetFloors(floorsStr: string) {
    const floors = Math.max(1, toCount(floorsStr || "1"));
    setPlan((prev) => {
      const internalStairs =
        floors > 1 && (!prev.internalStaircaseCount || prev.internalStaircaseCount === "0")
          ? String(floors - 1)
          : prev.internalStaircaseCount || (floors > 1 ? "1" : "0");
      return {
        ...prev,
        floors: floorsStr,
        staircase: floors > 1 ? "yes" : prev.staircase,
        internalStaircaseCount: internalStairs,
        staircaseCount: internalStairs,
      };
    });
    setValues((prev) => {
      const perFloor = parseNumber(prev.builtUpAreaPerFloor);
      if (perFloor && perFloor > 0) {
        return {
          ...prev,
          floors: floorsStr,
          builtUpArea: String(Math.round(perFloor * floors)),
        };
      }
      return { ...prev, floors: floorsStr };
    });
    setPlanErrors((prev) => {
      const next = { ...prev };
      delete next.floors;
      return next;
    });
    setNotice(null);
    setPreview(null);
  }

  function handleEstimateBuiltUp(coverageRatio: number = 0.6) {
    if (plotArea === null) {
      setErrors((prev) => {
        const next = { ...prev };
        const length = parseNumber(values.plotLength);
        const width = parseNumber(values.plotWidth);
        if (length === null || length <= 0) {
          next.plotLength = "Please enter a valid plot length first.";
        }
        if (width === null || width <= 0) {
          next.plotWidth = "Please enter a valid plot width first.";
        }
        return next;
      });
      setNotice("Enter the plot length and width in Step 1 before estimating built-up area.");
      return;
    }
    const floors = Math.max(1, toCount(plan.floors || values.floors || "1"));
    const perFloor = Math.round(plotArea * coverageRatio);
    const total = Math.round(perFloor * floors);

    setValues((prev) => ({
      ...prev,
      builtUpAreaPerFloor: String(perFloor),
      builtUpArea: String(total),
      floors: String(floors),
    }));
    setPlan((prev) => ({
      ...prev,
      builtUpAreaPerFloor: String(perFloor),
      totalBuiltUpArea: String(total),
      floors: String(floors),
    }));
    setBuiltUpWasEstimated(true);
    setBuiltUpMode("estimate");
    setErrors((prev) => {
      const next = { ...prev };
      delete next.builtUpArea;
      delete next.builtUpAreaPerFloor;
      return next;
    });
    setPreview(null);
    setNotice(
      `Configured built-up area: ${formatArea(perFloor)}/floor × ${floors} floor(s) = ${formatArea(total)} Total Built-up Area (${Math.round(coverageRatio * 100)}% coverage). You can edit these values anytime.`,
    );
  }

  function setPlanField<K extends keyof HousePlanValues>(field: K, value: HousePlanValues[K]) {
    setPlan((prev) => ({ ...prev, [field]: value }));
    setPlanErrors((prev) => {
      if (!(field in prev)) return prev;
      const next = { ...prev };
      delete next[field as keyof HousePlanErrors];
      return next;
    });
    setNotice(null);
    setPreview(null);
  }

  function setRoom(room: RoomId, value: string) {
    setPlan((prev) => ({ ...prev, rooms: { ...prev.rooms, [room]: value } }));
    setPlanErrors((prev) => {
      if (!prev[room]) return prev;
      const next = { ...prev };
      delete next[room];
      return next;
    });
    setNotice(null);
    setPreview(null);
  }

  function stepRoom(room: RoomId, delta: number) {
    const current = toCount(plan.rooms[room]);
    const next = Math.max(0, current + delta);
    setRoom(room, String(next));
  }

  function toggleFeature(feature: FeatureId) {
    setPlan((prev) => ({
      ...prev,
      features: prev.features.includes(feature)
        ? prev.features.filter((f) => f !== feature)
        : [...prev.features, feature],
    }));
    setNotice(null);
    setPreview(null);
  }

  function setMaterialPreference(
    key: keyof NonNullable<HousePlanValues["materialPreferences"]>,
    val: string,
  ) {
    setPlan((prev) => ({
      ...prev,
      materialPreferences: {
        ...(prev.materialPreferences || {}),
        [key]: val,
      },
    }));
  }

  // Load demo example as secondary utility
  function handleLoadDemo() {
    const demo = buildDemoExample();
    setValues({
      plotLength: demo.plotLength,
      plotWidth: demo.plotWidth,
      builtUpArea: demo.builtUpArea,
      quality: demo.quality,
      costPerSqft: demo.costPerSqft,
      targetBudget: demo.targetBudget,
    });
    setPlan(demo.plan);
    setBuiltUpMode("known");
    setBuiltUpWasEstimated(false);
    setErrors({});
    setPlanErrors({});
    setPreview(null);
    setCompletedSteps(new Set(["plot", "building", "rooms", "features", "quality"]));
    setNotice("Architectural demo plan loaded. Every dimension and rate remains fully editable.");
  }

  // Reset to blank form as secondary utility
  function handleResetToBlank() {
    setValues({ ...BLANK_FORM });
    setErrors({});
    setPlan(createBlankHousePlan());
    setPlanErrors({});
    setBuiltUpMode("");
    setBuiltUpWasEstimated(false);
    setQtyDrafts({});
    setPreview(null);
    setSimMaterial("");
    setSimRate("");
    setShowAssumptions(false);
    setMethod("quick");
    setCompletedSteps(new Set());
    resetSession();
    setCurrentStep("plot");
    setNotice("Form cleared. Starting fresh with clean architectural fields.");
  }

  // Step transition logic
  const stepIds: PlannerStepId[] = ["plot", "building", "rooms", "features", "quality", "budget"];
  const currentStepIndex = stepIds.indexOf(currentStep);

  function validateCurrentStep(): boolean {
    const nextErrors: FieldErrors = {};
    const nextPlanErrors: HousePlanErrors = {};

    if (currentStep === "plot") {
      const len = parseNumber(values.plotLength);
      const wid = parseNumber(values.plotWidth);
      if (!values.plotLength?.trim()) nextErrors.plotLength = "Please enter the plot length.";
      else if (len === null || len <= 0)
        nextErrors.plotLength = "Plot length must be greater than 0.";
      if (!values.plotWidth?.trim()) nextErrors.plotWidth = "Please enter the plot width.";
      else if (wid === null || wid <= 0)
        nextErrors.plotWidth = "Plot width must be greater than 0.";
    } else if (currentStep === "building") {
      const bua = parseNumber(values.builtUpArea);
      if (!values.builtUpArea?.trim())
        nextErrors.builtUpArea = "Please enter your built-up area or use the Estimate tool.";
      else if (bua === null || bua <= 0)
        nextErrors.builtUpArea = "Built-up area must be greater than 0.";
      if (!plan.floors?.toString()?.trim())
        nextPlanErrors.floors = "Please select or enter the number of floors.";
    } else if (currentStep === "rooms") {
      const pErrors = validateHousePlan(plan);
      if (pErrors.bedrooms) nextPlanErrors.bedrooms = pErrors.bedrooms;
      if (pErrors.bathrooms) nextPlanErrors.bathrooms = pErrors.bathrooms;
      if (pErrors.kitchens) nextPlanErrors.kitchens = pErrors.kitchens;
    } else if (currentStep === "quality") {
      if (!values.quality) nextErrors.quality = "Please choose a construction quality tier.";
    }

    setErrors((prev) => ({ ...prev, ...nextErrors }));
    setPlanErrors((prev) => ({ ...prev, ...nextPlanErrors }));

    const hasStepErrors =
      Object.keys(nextErrors).length > 0 || Object.keys(nextPlanErrors).length > 0;
    return !hasStepErrors;
  }

  function handleNextStep() {
    if (validateCurrentStep()) {
      setCompletedSteps((prev) => new Set(prev).add(currentStep));
      if (currentStepIndex < stepIds.length - 1) {
        setCurrentStep(stepIds[currentStepIndex + 1]);
        window.scrollTo({ top: 120, behavior: "smooth" });
      }
    } else {
      setNotice("Please fill in the required fields before continuing.");
    }
  }

  function handlePrevStep() {
    if (currentStepIndex > 0) {
      setCurrentStep(stepIds[currentStepIndex - 1]);
      window.scrollTo({ top: 120, behavior: "smooth" });
    }
  }

  function buildDetailed(): DetailedResult | null {
    const nextErrors = validateDetailedForm({
      plotLength: values.plotLength,
      plotWidth: values.plotWidth,
      builtUpArea: values.builtUpArea,
      quality: values.quality,
      targetBudget: values.targetBudget,
    });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setNotice("Please fix the highlighted fields to generate your detailed estimate.");
      return null;
    }
    const quality = values.quality as QualityTier;
    const floors = Math.max(1, toCount(plan.floors || values.floors || "1"));
    const rawTotal = parseNumber(values.builtUpArea);
    const rawPerFloor = parseNumber(values.builtUpAreaPerFloor);

    let perFloor = rawPerFloor;
    let total = rawTotal;

    if (total === null || total <= 0) {
      if (perFloor !== null && perFloor > 0) {
        total = perFloor * floors;
      }
    }
    if (perFloor === null || perFloor <= 0) {
      if (total !== null && total > 0) {
        perFloor = Math.round(total / floors);
      }
    }

    const planSnapshot = snapshotHousePlan({
      ...plan,
      floors: String(floors),
      builtUpAreaPerFloor: perFloor ? String(perFloor) : undefined,
      totalBuiltUpArea: total ? String(total) : undefined,
    });

    return computeDetailedEstimate({
      project: {
        plotLength: parseNumber(values.plotLength),
        plotWidth: parseNumber(values.plotWidth),
        plotArea,
        floors,
        builtUpAreaPerFloor: perFloor ?? 0,
        totalBuiltUpArea: total ?? 0,
        builtUpArea: total ?? 0,
        builtUpAreaWasEstimated: builtUpWasEstimated,
        quality,
        qualityLabel: QUALITY_OPTIONS.find((q) => q.id === quality)?.label ?? "Standard",
        locationId,
        locationLabel: selectedLocation.label ?? "National average (India)",
        targetBudget: parseNumber(values.targetBudget),
        planSnapshot,
      },
      locationId,
      customRates,
      manualQuantities,
    });
  }

  function handleCalculate() {
    const floors = Math.max(1, toCount(plan.floors || values.floors || "1"));
    const rawTotal = parseNumber(values.builtUpArea);
    const rawPerFloor = parseNumber(values.builtUpAreaPerFloor);

    let perFloor = rawPerFloor;
    let totalBuiltUp = rawTotal;

    if (totalBuiltUp === null || totalBuiltUp <= 0) {
      if (perFloor !== null && perFloor > 0) {
        totalBuiltUp = perFloor * floors;
      }
    }
    if (perFloor === null || perFloor <= 0) {
      if (totalBuiltUp !== null && totalBuiltUp > 0) {
        perFloor = Math.round(totalBuiltUp / floors);
      }
    }

    const safePerFloor = perFloor ?? 0;
    const safeTotalBuiltUp = totalBuiltUp ?? 0;

    const normalizedPlan = {
      ...plan,
      floors: String(floors),
      builtUpAreaPerFloor: String(safePerFloor),
      totalBuiltUpArea: String(safeTotalBuiltUp),
      basement: plan.basement || "no",
      staircase: plan.staircase || (floors > 1 ? "yes" : "no"),
      staircaseCount: plan.staircaseCount || (floors > 1 ? String(floors - 1) : "0"),
      internalStaircaseCount:
        plan.internalStaircaseCount || (floors > 1 ? String(floors - 1) : "0"),
      lift: plan.lift || "no",
      parkingSpaces: plan.parkingSpaces || "0",
      staircaseStepsRequired: plan.staircaseStepsRequired || "0",
    };

    const nextPlanErrors = validateHousePlan(normalizedPlan);
    setPlanErrors(nextPlanErrors);

    const valuesWithFloors: CalculatorFormValues = {
      ...values,
      floors: String(floors),
      builtUpAreaPerFloor: String(safePerFloor),
      builtUpArea: String(safeTotalBuiltUp),
    };

    const { errors: nextErrors, result: quickResult } = calculateEstimate(valuesWithFloors, {
      builtUpAreaWasEstimated: builtUpWasEstimated,
    });
    setErrors(nextErrors);

    if (nextErrors.builtUpArea || nextErrors.plotLength || nextErrors.plotWidth) {
      setNotice("Please check the highlighted fields to generate your estimate.");
      return;
    }

    const detailedResult = computeDetailedEstimate({
      project: {
        plotLength: parseNumber(values.plotLength),
        plotWidth: parseNumber(values.plotWidth),
        plotArea,
        floors,
        builtUpAreaPerFloor: safePerFloor,
        totalBuiltUpArea: safeTotalBuiltUp,
        builtUpArea: safeTotalBuiltUp,
        builtUpAreaWasEstimated: builtUpWasEstimated,
        quality: (values.quality || "standard") as QualityTier,
        qualityLabel:
          QUALITY_OPTIONS.find((q) => q.id === (values.quality || "standard"))?.label ?? "Standard",
        locationId,
        locationLabel: selectedLocation.label ?? "National average (India)",
        targetBudget: parseNumber(values.targetBudget),
        planSnapshot: snapshotHousePlan(normalizedPlan),
      },
      locationId,
      customRates,
      manualQuantities,
    });

    setHousePlan(snapshotHousePlan(normalizedPlan));
    setCalculationResult(quickResult);
    setDetailedResult(detailedResult);
    setPreview(detailedResult);
    setNotice(null);
    navigate({ to: "/results" });
  }

  function handlePreview() {
    const result = buildDetailed();
    if (result) {
      setPreview(result);
      setNotice(null);
    }
  }

  const simulation = useMemo(() => {
    if (!preview || simMaterial === "") return null;
    const trimmedSim = (simRate ?? "").trim();
    const rate = Number(trimmedSim);
    if (trimmedSim === "" || !Number.isFinite(rate) || rate <= 0) return null;
    return simulatePriceImpact(preview, simMaterial, rate);
  }, [preview, simMaterial, simRate]);

  // Rough total for stage breakdown preview
  const estimatedTotalCost = useMemo(() => {
    const bua = parseNumber(values.builtUpArea);
    const rate = parseNumber(values.costPerSqft);
    if (bua && rate && bua > 0 && rate > 0) return bua * rate;
    const tb = parseNumber(values.targetBudget);
    if (tb && tb > 0) return tb;
    return null;
  }, [values.builtUpArea, values.costPerSqft, values.targetBudget]);

  return (
    <SiteShell>
      {/* Premium Architectural Header */}
      <div className="border-b border-border/80 bg-navy text-navy-foreground">
        <div className="mx-auto w-full max-w-6xl px-5 py-9">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-accent/20 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-accent border border-accent/30">
                  <Sparkles className="size-3.5" />
                  BUILDWISE AI
                </span>
                <span className="text-xs font-semibold text-navy-foreground/75">
                  Plan Smart. Build Better.
                </span>
              </div>
              <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl md:text-4xl">
                Architectural House Planner
              </h1>
              <p className="mt-1.5 max-w-2xl text-xs sm:text-sm text-navy-foreground/80 leading-relaxed">
                Step-by-step residential engineering planner. Configure your plot, structure, room
                inventory, finishes, and budget rates with live architectural preview.
              </p>
            </div>

            {/* Subtle secondary utilities */}
            <div className="flex items-center gap-2 pt-2 md:pt-0">
              <button
                type="button"
                onClick={handleLoadDemo}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/20"
                title="Populate realistic architectural planning example"
              >
                <Wand2 className="size-3.5 text-accent" />
                <span>Load Demo Plan</span>
              </button>
              <button
                type="button"
                onClick={handleResetToBlank}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-2.5 py-1.5 text-xs font-medium text-navy-foreground/75 transition-colors hover:bg-white/10 hover:text-white"
                title="Reset all inputs to blank"
              >
                <RotateCcw className="size-3" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main App Workspace */}
      <div className="mx-auto w-full max-w-6xl px-5 py-8">
        {/* Step Progress Indicator */}
        <StepIndicator
          currentStep={currentStep}
          onSelectStep={(step) => {
            setCurrentStep(step);
            setNotice(null);
          }}
          completedSteps={completedSteps}
        />

        {/* Global Notice Alert if any */}
        {notice && (
          <div className="mt-4 flex items-center justify-between rounded-lg border border-primary/30 bg-primary/10 px-4 py-2.5 text-xs font-medium text-primary">
            <div className="flex items-center gap-2">
              <Info className="size-4 shrink-0" />
              <span>{notice}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-xs font-bold hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Workspace Layout: Left Step Wizard + Right Live Preview */}
        <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_22rem] lg:items-start">
          {/* Active Step Panel */}
          <div className="space-y-6">
            {/* ========================================================================= */}
            {/* STEP 1: PLOT DETAILS                                                      */}
            {/* ========================================================================= */}
            {currentStep === "plot" && (
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <div className="flex items-baseline justify-between border-b border-border/70 pb-4">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-primary">
                      Step 1 of 6
                    </span>
                    <h2 className="text-xl font-bold text-foreground">
                      Plot Dimensions &amp; Site Details
                    </h2>
                  </div>
                  <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-muted-foreground">
                    Site Foundation
                  </span>
                </div>

                {/* Quick Standard Plot Presets */}
                <div className="mt-5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-foreground">
                      Standard Plot Size Presets
                    </span>
                    <span className="text-muted-foreground">Click to quick-fill dimensions</span>
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {STANDARD_PLOT_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setField("plotLength", preset.length);
                          setField("plotWidth", preset.width);
                        }}
                        className={`rounded-lg border p-2.5 text-left transition-colors ${
                          values.plotLength === preset.length && values.plotWidth === preset.width
                            ? "border-primary bg-primary/5 ring-1 ring-primary"
                            : "border-border hover:bg-secondary/70"
                        }`}
                      >
                        <span className="block text-xs font-bold text-foreground">
                          {preset.label} ft
                        </span>
                        <span className="text-[11px] text-muted-foreground">{preset.area}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Plot Length & Width Fields */}
                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="plotLength"
                      className="flex items-center justify-between text-xs font-bold text-foreground"
                    >
                      <span>Plot Length</span>
                      <span className="text-muted-foreground">ft (feet)</span>
                    </label>
                    <div className="mt-1.5">
                      <CleanNumericInput
                        id="plotLength"
                        value={values.plotLength}
                        onChange={(val) => setField("plotLength", val)}
                        unit="ft"
                        placeholder="e.g. 50"
                        error={errors.plotLength}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="plotWidth"
                      className="flex items-center justify-between text-xs font-bold text-foreground"
                    >
                      <span>Plot Width</span>
                      <span className="text-muted-foreground">ft (feet)</span>
                    </label>
                    <div className="mt-1.5">
                      <CleanNumericInput
                        id="plotWidth"
                        value={values.plotWidth}
                        onChange={(val) => setField("plotWidth", val)}
                        unit="ft"
                        placeholder="e.g. 30"
                        error={errors.plotWidth}
                      />
                    </div>
                  </div>
                </div>

                {/* Automatically Calculated Plot Area Indicator */}
                <div className="mt-5 rounded-xl border border-primary/20 bg-primary/5 p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Ruler className="size-4 text-primary" />
                      <span className="text-xs font-bold uppercase tracking-wider text-primary">
                        Plot Area (Auto-Calculated)
                      </span>
                    </div>
                    <span className="text-xs text-muted-foreground">Length × Width</span>
                  </div>
                  <div className="mt-1.5 flex items-baseline gap-2">
                    <span className="text-2xl font-black tracking-tight text-foreground tabular-nums">
                      {plotArea === null ? "—" : formatArea(plotArea)}
                    </span>
                    {plotArea !== null && (
                      <span className="text-xs text-muted-foreground">
                        (≈ {formatNumber(plotArea / 9, 1)} sq.yards)
                      </span>
                    )}
                  </div>
                </div>

                {/* Plot Shape */}
                <div className="mt-6">
                  <label className="text-xs font-bold uppercase tracking-wider text-foreground">
                    Plot Geometry &amp; Shape
                  </label>
                  <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
                    {PLOT_SHAPES.map((shape) => {
                      const selected = (plan.plotShape || "rectangular") === shape.id;
                      return (
                        <button
                          key={shape.id}
                          type="button"
                          onClick={() => setPlanField("plotShape", shape.id)}
                          className={`rounded-lg border p-3 text-left transition-all ${
                            selected
                              ? "border-primary bg-primary/5 ring-1 ring-primary"
                              : "border-border hover:bg-secondary/70"
                          }`}
                        >
                          <span className="text-xs font-bold text-foreground">{shape.label}</span>
                          <span className="mt-0.5 block text-[11px] text-muted-foreground">
                            {shape.desc}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Facing Direction */}
                <div className="mt-6">
                  <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-foreground">
                    <Compass className="size-3.5 text-primary" />
                    <span>Facing Direction (Vastu Alignment)</span>
                  </label>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {FACING_OPTIONS.map((f) => {
                      const selected = (plan.facing || "east") === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setPlanField("facing", f.id)}
                          className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left transition-all ${
                            selected
                              ? "border-primary bg-primary/5 text-primary ring-1 ring-primary font-bold"
                              : "border-border text-foreground hover:bg-secondary/70 text-xs font-medium"
                          }`}
                        >
                          <span className="truncate text-xs">{f.label.split(" ")[0]}</span>
                          <span className="text-[10px] text-muted-foreground font-mono">
                            {f.angle}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Construction Location */}
                <div className="mt-6 border-t border-border/70 pt-5">
                  <div className="flex items-center justify-between mb-2">
                    <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-foreground">
                      <MapPin className="size-3.5 text-primary" />
                      <span>Construction Location (All-India Pricing Engine)</span>
                    </label>
                    <span className="text-xs text-muted-foreground">
                      City, town, district or PIN code
                    </span>
                  </div>
                  <p className="mb-3 text-xs text-muted-foreground">
                    Search your construction site location. BUILDWISE AI calibrates materials and
                    labour benchmarks to your local wholesale hub.
                  </p>
                  <LocationSearch
                    value={selectedLocation}
                    onChange={(loc) => {
                      setSelectedLocation(loc);
                      setPreview(null);
                    }}
                    showQuickChips={true}
                  />
                </div>
              </div>
            )}

            {/* ========================================================================= */}
            {/* STEP 2: BUILDING DETAILS                                                  */}
            {/* ========================================================================= */}
            {currentStep === "building" && (
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <div className="flex items-baseline justify-between border-b border-border/70 pb-4">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-primary">
                      Step 2 of 6
                    </span>
                    <h2 className="text-xl font-bold text-foreground">
                      Building Profile &amp; Multi-Floor Built-up Area
                    </h2>
                  </div>
                  <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-muted-foreground">
                    Structural Geometry
                  </span>
                </div>

                {/* Number of Floors Elevation First */}
                <div className="mt-6">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold uppercase tracking-wider text-foreground">
                      Number of Floors
                    </label>
                    <span className="text-xs text-muted-foreground">Vertical Elevation</span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Select how many floor levels your building will have. Total built-up area scales
                    with the number of floors.
                  </p>

                  {/* Floor presets */}
                  <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {FLOOR_PRESETS.map((fl) => {
                      const selected = (toCount(plan.floors) || 1) === fl.count;
                      return (
                        <button
                          key={fl.count}
                          type="button"
                          onClick={() => handleSetFloors(fl.count)}
                          className={`rounded-lg border p-3 text-left transition-all ${
                            selected
                              ? "border-primary bg-primary/5 ring-1 ring-primary"
                              : "border-border hover:bg-secondary/70"
                          }`}
                        >
                          <span className="block text-xs font-bold text-foreground">
                            {fl.badge}
                          </span>
                          <span className="text-[11px] text-muted-foreground">{fl.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom floor count input */}
                  <div className="mt-4 flex items-center gap-3">
                    <label
                      htmlFor="customFloors"
                      className="text-xs text-muted-foreground font-medium"
                    >
                      Custom Floor Count:
                    </label>
                    <CleanStepper
                      value={toCount(plan.floors) || 1}
                      onChange={(cnt) => handleSetFloors(cnt)}
                      min={1}
                      max={20}
                      unit="floors"
                    />
                  </div>
                  {planErrors.floors && (
                    <p className="mt-1.5 text-xs font-medium text-destructive">
                      {planErrors.floors}
                    </p>
                  )}
                </div>

                {/* Built-up Area Inputs (Per Floor and Total Built-up Area) */}
                <div className="mt-8 border-t border-border/70 pt-6">
                  <div className="flex items-baseline justify-between">
                    <label className="text-xs font-bold uppercase tracking-wider text-foreground">
                      Built-up Area Configuration
                    </label>
                    <span className="text-xs font-semibold text-muted-foreground">sq.ft</span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Enter either the <strong>Per-Floor Area</strong> or the{" "}
                    <strong>Total Built-up Area</strong>. BUILDWISE AI synchronizes both based on
                    your {toCount(plan.floors) || 1} floor(s).
                  </p>

                  <div className="mt-4 grid gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="builtUpAreaPerFloor"
                        className="flex items-center justify-between text-xs font-bold text-foreground"
                      >
                        <span>Built-up Area Per Floor</span>
                        <span className="text-muted-foreground">Slab footprint</span>
                      </label>
                      <div className="mt-1.5">
                        <CleanNumericInput
                          id="builtUpAreaPerFloor"
                          value={values.builtUpAreaPerFloor}
                          onChange={(val) => handleSetPerFloorArea(val)}
                          unit="sq.ft"
                          placeholder="e.g. 1500"
                        />
                      </div>
                      <span className="mt-1 block text-[11px] text-muted-foreground">
                        Ground slab construction footprint
                      </span>
                    </div>

                    <div>
                      <label
                        htmlFor="builtUpArea"
                        className="flex items-center justify-between text-xs font-bold text-foreground"
                      >
                        <span>Total Built-up Area (All Floors)</span>
                        <span className="text-primary font-bold">Chargeable Area</span>
                      </label>
                      <div className="mt-1.5">
                        <CleanNumericInput
                          id="builtUpArea"
                          value={values.builtUpArea}
                          onChange={(val) => handleSetTotalBuiltUp(val)}
                          unit="sq.ft"
                          placeholder="e.g. 4500"
                          error={errors.builtUpArea}
                        />
                      </div>
                      <span className="mt-1 block text-[11px] text-muted-foreground">
                        Total area across all {toCount(plan.floors) || 1} floor(s)
                      </span>
                    </div>
                  </div>

                  {/* Quick Preset Buttons for Built-up Area */}
                  {plotArea !== null && plotArea > 0 && (
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-muted-foreground">
                        Quick Coverage Presets:
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const perFloor = plotArea;
                          handleSetPerFloorArea(String(perFloor));
                        }}
                        className="rounded-md border border-border bg-secondary/50 px-2.5 py-1 text-xs font-medium text-foreground hover:bg-secondary"
                      >
                        100% Plot Coverage ({formatArea(plotArea)}/fl ={" "}
                        {formatArea(plotArea * (toCount(plan.floors) || 1))})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const perFloor = Math.round(plotArea * 0.6);
                          handleSetPerFloorArea(String(perFloor));
                        }}
                        className="rounded-md border border-border bg-secondary/50 px-2.5 py-1 text-xs font-medium text-foreground hover:bg-secondary"
                      >
                        60% Setback Standard ({formatArea(Math.round(plotArea * 0.6))}/fl ={" "}
                        {formatArea(Math.round(plotArea * 0.6) * (toCount(plan.floors) || 1))})
                      </button>
                    </div>
                  )}

                  {builtUpWasEstimated && (
                    <p className="mt-2 text-xs text-primary font-medium">
                      Estimated based on 60% ground coverage × {toCount(plan.floors) || 1} floor(s).
                      You can adjust these numbers anytime.
                    </p>
                  )}
                </div>

                {/* MATHEMATICAL VERIFICATION CARD */}
                {plotArea !== null && plotArea > 0 && (
                  <div className="mt-6 rounded-xl border border-primary/25 bg-gradient-to-br from-primary/10 via-primary/5 to-background p-4.5">
                    <div className="flex items-center gap-2 border-b border-primary/15 pb-2.5">
                      <Calculator className="size-4 text-primary" />
                      <span className="text-xs font-bold uppercase tracking-wider text-primary">
                        Multi-Floor Calculation Verification
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <div className="rounded-lg border border-border/80 bg-background/80 p-2.5">
                        <span className="text-[10px] font-semibold text-muted-foreground uppercase">
                          Plot Area
                        </span>
                        <p className="text-sm font-bold text-foreground tabular-nums">
                          {formatArea(plotArea)}
                        </p>
                        <span className="text-[10px] text-muted-foreground">
                          {values.plotLength} ft × {values.plotWidth} ft
                        </span>
                      </div>

                      <div className="rounded-lg border border-border/80 bg-background/80 p-2.5">
                        <span className="text-[10px] font-semibold text-muted-foreground uppercase">
                          Built-up / Floor
                        </span>
                        <p className="text-sm font-bold text-foreground tabular-nums">
                          {formatArea(
                            parseNumber(values.builtUpAreaPerFloor) ||
                              (parseNumber(values.builtUpArea)
                                ? Math.round(
                                    (parseNumber(values.builtUpArea) || 0) /
                                      (toCount(plan.floors) || 1),
                                  )
                                : 0),
                          )}
                        </p>
                        <span className="text-[10px] text-muted-foreground">Per floor slab</span>
                      </div>

                      <div className="rounded-lg border border-border/80 bg-background/80 p-2.5">
                        <span className="text-[10px] font-semibold text-muted-foreground uppercase">
                          Floors
                        </span>
                        <p className="text-sm font-bold text-foreground tabular-nums">
                          {toCount(plan.floors) || 1} Floor
                          {(toCount(plan.floors) || 1) > 1 ? "s" : ""}
                        </p>
                        <span className="text-[10px] text-muted-foreground">
                          {(toCount(plan.floors) || 1) === 1
                            ? "Ground floor"
                            : `G + ${(toCount(plan.floors) || 1) - 1}`}
                        </span>
                      </div>

                      <div className="rounded-lg border border-primary/30 bg-primary/10 p-2.5">
                        <span className="text-[10px] font-bold text-primary uppercase">
                          Total Built-up Area
                        </span>
                        <p className="text-sm font-extrabold text-primary tabular-nums">
                          {formatArea(
                            parseNumber(values.builtUpArea) ||
                              (parseNumber(values.builtUpAreaPerFloor) || 0) *
                                (toCount(plan.floors) || 1),
                          )}
                        </p>
                        <span className="text-[10px] font-medium text-primary/80">
                          Chargeable area
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/15 bg-background/90 px-3 py-2 text-xs">
                      <span className="font-semibold text-foreground">
                        Calculation:{" "}
                        <span className="text-primary tabular-nums">
                          {formatArea(
                            parseNumber(values.builtUpAreaPerFloor) ||
                              (parseNumber(values.builtUpArea)
                                ? Math.round(
                                    (parseNumber(values.builtUpArea) || 0) /
                                      (toCount(plan.floors) || 1),
                                  )
                                : 0),
                          )}{" "}
                          × {toCount(plan.floors) || 1} ={" "}
                          {formatArea(
                            parseNumber(values.builtUpArea) ||
                              (parseNumber(values.builtUpAreaPerFloor) || 0) *
                                (toCount(plan.floors) || 1),
                          )}
                        </span>
                      </span>
                      <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                        ✓ Cost estimation strictly uses this total built-up area
                      </span>
                    </div>
                  </div>
                )}

                {/* Construction Type */}
                <div className="mt-8 border-t border-border/70 pt-6">
                  <label className="text-xs font-bold uppercase tracking-wider text-foreground">
                    Construction Structural Type
                  </label>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Choose the structural frame engineering system for your foundation and walls.
                  </p>

                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {CONSTRUCTION_TYPES.map((type) => {
                      const selected = (plan.constructionType || "framed") === type.id;
                      return (
                        <button
                          key={type.id}
                          type="button"
                          onClick={() => setPlanField("constructionType", type.id)}
                          className={`rounded-xl border p-4 text-left transition-all ${
                            selected
                              ? "border-primary bg-primary/5 ring-1 ring-primary shadow-xs"
                              : "border-border hover:bg-secondary/70"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-bold text-foreground">{type.label}</span>
                            <span className="rounded bg-secondary px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                              {type.tag}
                            </span>
                          </div>
                          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                            {type.desc}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ========================================================================= */}
            {/* STEP 3: ROOMS                                                             */}
            {/* ========================================================================= */}
            {currentStep === "rooms" && (
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <div className="flex items-baseline justify-between border-b border-border/70 pb-4">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-primary">
                      Step 3 of 6
                    </span>
                    <h2 className="text-xl font-bold text-foreground">
                      Room Inventory &amp; Layout
                    </h2>
                  </div>
                  <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-muted-foreground">
                    Spatial Planning
                  </span>
                </div>

                <p className="mt-3 text-xs text-muted-foreground">
                  Specify the number of rooms for your residence using the steppers or numeric input
                  fields.
                </p>

                {/* Primary Room Steppers */}
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  {/* Bedrooms */}
                  <RoomStepper
                    label="Bedrooms"
                    sub="Master, kids and guest suites"
                    icon={BedDouble}
                    value={plan.rooms.bedrooms}
                    error={planErrors.bedrooms}
                    onChange={(v) => setRoom("bedrooms", v)}
                    onIncrement={() => stepRoom("bedrooms", 1)}
                    onDecrement={() => stepRoom("bedrooms", -1)}
                  />

                  {/* Bathrooms */}
                  <RoomStepper
                    label="Bathrooms"
                    sub="Attached toilets & powder rooms"
                    icon={Bath}
                    value={plan.rooms.bathrooms}
                    error={planErrors.bathrooms}
                    onChange={(v) => setRoom("bathrooms", v)}
                    onIncrement={() => stepRoom("bathrooms", 1)}
                    onDecrement={() => stepRoom("bathrooms", -1)}
                  />

                  {/* Kitchens */}
                  <RoomStepper
                    label="Kitchens"
                    sub="Wet & dry preparation areas"
                    icon={Utensils}
                    value={plan.rooms.kitchens}
                    error={planErrors.kitchens}
                    onChange={(v) => setRoom("kitchens", v)}
                    onIncrement={() => stepRoom("kitchens", 1)}
                    onDecrement={() => stepRoom("kitchens", -1)}
                  />

                  {/* Living Rooms */}
                  <RoomStepper
                    label="Living Rooms"
                    sub="Formal hall & family lounge"
                    icon={Home}
                    value={plan.rooms.livingRooms}
                    error={planErrors.livingRooms}
                    onChange={(v) => setRoom("livingRooms", v)}
                    onIncrement={() => stepRoom("livingRooms", 1)}
                    onDecrement={() => stepRoom("livingRooms", -1)}
                  />

                  {/* Dining Rooms */}
                  <RoomStepper
                    label="Dining Rooms"
                    sub="Dedicated dining space"
                    icon={Utensils}
                    value={plan.rooms.diningRooms}
                    error={planErrors.diningRooms}
                    onChange={(v) => setRoom("diningRooms", v)}
                    onIncrement={() => stepRoom("diningRooms", 1)}
                    onDecrement={() => stepRoom("diningRooms", -1)}
                  />

                  {/* Pooja Room */}
                  <RoomStepper
                    label="Pooja Room"
                    sub="Sacred prayer sanctum (Vastu oriented)"
                    icon={Sparkles}
                    value={plan.rooms.poojaRooms}
                    error={planErrors.poojaRooms}
                    onChange={(v) => setRoom("poojaRooms", v)}
                    onIncrement={() => stepRoom("poojaRooms", 1)}
                    onDecrement={() => stepRoom("poojaRooms", -1)}
                  />

                  {/* Study Room */}
                  <RoomStepper
                    label="Study / Home Office"
                    sub="Quiet workspace or library"
                    icon={Layers}
                    value={plan.rooms.studyRooms}
                    error={planErrors.studyRooms}
                    onChange={(v) => setRoom("studyRooms", v)}
                    onIncrement={() => stepRoom("studyRooms", 1)}
                    onDecrement={() => stepRoom("studyRooms", -1)}
                  />

                  {/* Store Room */}
                  <RoomStepper
                    label="Store Room"
                    sub="Pantry & dry storage"
                    icon={Boxes}
                    value={plan.rooms.storeRooms}
                    error={planErrors.storeRooms}
                    onChange={(v) => setRoom("storeRooms", v)}
                    onIncrement={() => stepRoom("storeRooms", 1)}
                    onDecrement={() => stepRoom("storeRooms", -1)}
                  />
                </div>

                {/* Additional utility room fields */}
                <div className="mt-6 border-t border-border/70 pt-5">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Additional Spaces
                  </span>
                  <div className="mt-3 grid gap-4 sm:grid-cols-2">
                    <RoomStepper
                      label="Balconies"
                      sub="Outdoor sit-outs and decks"
                      icon={Maximize2}
                      value={plan.rooms.balconies}
                      error={planErrors.balconies}
                      onChange={(v) => setRoom("balconies", v)}
                      onIncrement={() => stepRoom("balconies", 1)}
                      onDecrement={() => stepRoom("balconies", -1)}
                    />

                    <RoomStepper
                      label="Utility / Wash Area"
                      sub="Washing machine & drying yard"
                      icon={Hammer}
                      value={plan.rooms.utilityRooms}
                      error={planErrors.utilityRooms}
                      onChange={(v) => setRoom("utilityRooms", v)}
                      onIncrement={() => stepRoom("utilityRooms", 1)}
                      onDecrement={() => stepRoom("utilityRooms", -1)}
                    />
                  </div>

                  {/* Staircase Steps Required */}
                  <div className="mt-4 rounded-xl border border-border bg-secondary/30 p-4 transition-all">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <label
                          htmlFor="staircase-steps-required"
                          className="block text-xs font-bold text-foreground"
                        >
                          Staircase Steps Required
                        </label>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Enter the total number of steps required for the staircase.
                        </p>
                      </div>
                      <div className="flex items-center gap-2 self-start sm:self-center">
                        <button
                          type="button"
                          id="staircase-steps-decrement"
                          onClick={() => {
                            const curr = Math.max(
                              0,
                              parseInt(plan.staircaseStepsRequired ?? "0", 10) || 0,
                            );
                            setPlanField("staircaseStepsRequired", String(Math.max(0, curr - 1)));
                          }}
                          className="flex size-8 items-center justify-center rounded-md border border-border bg-background hover:bg-secondary active:scale-95 transition-all text-foreground"
                          aria-label="Decrease steps"
                        >
                          <Minus className="size-3.5" />
                        </button>
                        <input
                          type="number"
                          id="staircase-steps-required"
                          min={0}
                          step={1}
                          value={plan.staircaseStepsRequired ?? "0"}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === "") {
                              setPlanField("staircaseStepsRequired", "");
                              return;
                            }
                            // Strip leading zeros to prevent concatenation like "01", "02"
                            const clean = val.replace(/^0+(?=\d)/, "");
                            const num = parseInt(clean, 10);
                            if (!isNaN(num) && num >= 0) {
                              setPlanField("staircaseStepsRequired", String(num));
                            }
                          }}
                          onBlur={() => {
                            if (
                              plan.staircaseStepsRequired === "" ||
                              isNaN(Number(plan.staircaseStepsRequired)) ||
                              Number(plan.staircaseStepsRequired) < 0
                            ) {
                              setPlanField("staircaseStepsRequired", "0");
                            }
                          }}
                          className="h-8 w-20 rounded-md border border-input bg-background px-2 text-center text-xs font-bold tabular-nums text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                        <button
                          type="button"
                          id="staircase-steps-increment"
                          onClick={() => {
                            const curr = Math.max(
                              0,
                              parseInt(plan.staircaseStepsRequired ?? "0", 10) || 0,
                            );
                            setPlanField("staircaseStepsRequired", String(curr + 1));
                          }}
                          className="flex size-8 items-center justify-center rounded-md border border-border bg-background hover:bg-secondary active:scale-95 transition-all text-foreground"
                          aria-label="Increase steps"
                        >
                          <Plus className="size-3.5" />
                        </button>
                        <span className="text-xs font-medium text-muted-foreground">steps</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Floor-by-Floor Room Distribution Matrix (Active for Multi-Floor Residences) */}
                {floorsCount > 1 && (
                  <div className="mt-8 border-t border-border/70 pt-6">
                    <FloorRoomMatrix
                      floors={floorsCount}
                      rooms={plan.rooms}
                      distribution={plan.roomDistribution}
                      onChangeDistribution={(dist) => setPlanField("roomDistribution", dist)}
                      onUpdateTotalRoom={(room, total) => setRoom(room, total)}
                    />
                  </div>
                )}
              </div>
            )}

            {/* ========================================================================= */}
            {/* STEP 4: FEATURES & UTILITIES                                              */}
            {/* ========================================================================= */}
            {currentStep === "features" && (
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <div className="flex items-baseline justify-between border-b border-border/70 pb-4">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-primary">
                      Step 4 of 6
                    </span>
                    <h2 className="text-xl font-bold text-foreground">
                      Features &amp; Infrastructure
                    </h2>
                  </div>
                  <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-muted-foreground">
                    Utilities &amp; Site Specs
                  </span>
                </div>

                {/* Core Site Features */}
                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  {/* Parking spaces */}
                  <div className="rounded-xl border border-border bg-secondary/30 p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Car className="size-4 text-primary" />
                        <span className="text-xs font-bold text-foreground">
                          Covered Car Parking
                        </span>
                      </div>
                      <span className="text-xs text-muted-foreground">₹1,50,000 / bay</span>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">Parking Bays:</span>
                      <CleanStepper
                        value={toCount(plan.parkingSpaces)}
                        onChange={(val) => setPlanField("parkingSpaces", String(val))}
                        min={0}
                        max={10}
                        unit="bays"
                      />
                    </div>
                  </div>

                  {/* Lift / Elevator */}
                  <div className="rounded-xl border border-border bg-secondary/30 p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Maximize2 className="size-4 text-primary" />
                        <span className="text-xs font-bold text-foreground">
                          Residential Lift / Elevator
                        </span>
                      </div>
                      <div className="flex rounded-md bg-secondary p-0.5">
                        <button
                          type="button"
                          onClick={() => setPlanField("lift", "yes")}
                          className={`rounded px-2.5 py-0.5 text-xs font-bold ${
                            plan.lift === "yes"
                              ? "bg-primary text-primary-foreground"
                              : "text-muted-foreground"
                          }`}
                        >
                          Yes
                        </button>
                        <button
                          type="button"
                          onClick={() => setPlanField("lift", "no")}
                          className={`rounded px-2.5 py-0.5 text-xs font-bold ${
                            plan.lift === "no"
                              ? "bg-primary text-primary-foreground"
                              : "text-muted-foreground"
                          }`}
                        >
                          No
                        </button>
                      </div>
                    </div>
                    <p className="mt-2 text-[11px] text-muted-foreground">
                      Shaft provisioning, pit excavation, and machine room head clearance (₹5,50,000
                      per unit).
                    </p>
                  </div>

                  {/* Compound Wall */}
                  <div className="sm:col-span-2 rounded-xl border border-border bg-secondary/30 p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Grid3X3 className="size-4 text-primary" />
                        <span className="text-xs font-bold text-foreground">
                          Compound Boundary Wall
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleFeature("compoundWall")}
                        className={`size-5 rounded-sm border flex items-center justify-center transition-colors ${
                          plan.features.includes("compoundWall")
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-muted-foreground/40 bg-background"
                        }`}
                      >
                        {plan.features.includes("compoundWall") && (
                          <Check className="size-3.5 stroke-[3]" />
                        )}
                      </button>
                    </div>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Solid masonry boundary wall with plinth beam, RCC column pillars, and coping
                      (₹1,250 / R.ft).
                    </p>

                    {plan.features.includes("compoundWall") && (
                      <div className="mt-3.5 pt-3 border-t border-border/70 flex flex-wrap items-center gap-3">
                        <div className="w-48">
                          <label className="block text-[11px] font-bold text-foreground mb-1">
                            Wall Running Length:
                          </label>
                          <CleanNumericInput
                            value={
                              plan.compoundWallRunningFeet ||
                              (plotArea &&
                              parseNumber(values.plotLength) &&
                              parseNumber(values.plotWidth)
                                ? String(
                                    2 *
                                      (parseNumber(values.plotLength)! +
                                        parseNumber(values.plotWidth)!),
                                  )
                                : "160")
                            }
                            onChange={(val) => setPlanField("compoundWallRunningFeet", val)}
                            unit="R.ft"
                            placeholder="e.g. 160"
                          />
                        </div>

                        {parseNumber(values.plotLength) && parseNumber(values.plotWidth) && (
                          <button
                            type="button"
                            onClick={() => {
                              const perimeter =
                                2 *
                                (parseNumber(values.plotLength)! + parseNumber(values.plotWidth)!);
                              setPlanField("compoundWallRunningFeet", String(perimeter));
                            }}
                            className="mt-4 rounded-md border border-border bg-background px-2.5 py-1.5 text-xs font-medium hover:bg-secondary"
                          >
                            Set to Plot Perimeter:{" "}
                            {2 * (parseNumber(values.plotLength)! + parseNumber(values.plotWidth)!)}{" "}
                            R.ft
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Additional infrastructure toggles */}
                <div className="mt-6 border-t border-border/70 pt-5">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Civil &amp; Architectural Inclusions
                  </span>
                  <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                    {[
                      {
                        id: "waterTank" as FeatureId,
                        label: "Underground Sump & Overhead Tank",
                        desc: "RCC or Sintex tanks",
                      },
                      {
                        id: "solarSystem" as FeatureId,
                        label: "Rooftop Solar & Inverter Provision",
                        desc: "Clean renewable power",
                      },
                      {
                        id: "borewell" as FeatureId,
                        label: "Borewell & Submersible Pump",
                        desc: "Ground water sourcing",
                      },
                      {
                        id: "modularKitchen" as FeatureId,
                        label: "Modular Kitchen Layout",
                        desc: "Factory cabinets & chimney",
                      },
                      {
                        id: "falseCeiling" as FeatureId,
                        label: "False Ceiling (Gypsum/POP)",
                        desc: "Cove lighting and finish",
                      },
                      {
                        id: "mainGate" as FeatureId,
                        label: "Designer Main Entrance Gate",
                        desc: "Steel / wrought iron",
                      },
                    ].map((f) => {
                      const selected = plan.features.includes(f.id);
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => toggleFeature(f.id)}
                          className={`flex items-start justify-between rounded-lg border p-3 text-left transition-colors ${
                            selected
                              ? "border-primary bg-primary/5 ring-1 ring-primary"
                              : "border-border hover:bg-secondary/70"
                          }`}
                        >
                          <div>
                            <span className="block text-xs font-bold text-foreground">
                              {f.label}
                            </span>
                            <span className="text-[11px] text-muted-foreground">{f.desc}</span>
                          </div>
                          <div
                            className={`size-4 rounded-sm border shrink-0 flex items-center justify-center ${
                              selected
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-muted-foreground/40 bg-background"
                            }`}
                          >
                            {selected && <Check className="size-3 stroke-[3]" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Other special requirements note */}
                <div className="mt-6 border-t border-border/70 pt-5">
                  <label
                    htmlFor="planner-notes"
                    className="text-xs font-bold uppercase tracking-wider text-foreground"
                  >
                    Other Special Architectural Requirements / Notes
                  </label>
                  <textarea
                    id="planner-notes"
                    rows={2}
                    value={plan.notes || ""}
                    onChange={(e) => setPlanField("notes", e.target.value)}
                    placeholder="e.g. Double height ceiling in living room, rainwater harvesting sump, terrace gazebo pergola..."
                    className="mt-2 w-full rounded-lg border border-input bg-background p-3 text-xs outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/25"
                  />
                </div>
              </div>
            )}

            {/* ========================================================================= */}
            {/* STEP 5: QUALITY & MATERIALS                                               */}
            {/* ========================================================================= */}
            {currentStep === "quality" && (
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <div className="flex items-baseline justify-between border-b border-border/70 pb-4">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-primary">
                      Step 5 of 6
                    </span>
                    <h2 className="text-xl font-bold text-foreground">
                      Construction Quality &amp; Materials
                    </h2>
                  </div>
                  <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-muted-foreground">
                    Specification Tiers
                  </span>
                </div>

                <p className="mt-3 text-xs text-muted-foreground">
                  Select your intended quality standard. Quality tiers inform material
                  specifications and standards without assuming hidden rates.
                </p>

                {/* Quality Tier Cards */}
                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  {QUALITY_OPTIONS.map((option) => {
                    const selected = values.quality === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setField("quality", option.id as QualityTier)}
                        className={`rounded-xl border p-4 text-left transition-all ${
                          selected
                            ? "border-primary bg-primary/5 ring-2 ring-primary/20 shadow-sm"
                            : "border-border hover:bg-secondary/70"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-foreground">{option.label}</span>
                          {selected && (
                            <span className="flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
                              <Check className="size-3 stroke-[3]" />
                            </span>
                          )}
                        </div>
                        <span className="mt-2 block text-xs leading-relaxed text-muted-foreground">
                          {option.description}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {errors.quality && (
                  <p className="mt-2 text-xs font-medium text-destructive">{errors.quality}</p>
                )}

                {/* Material Specification Preferences */}
                <div className="mt-8 border-t border-border/70 pt-6">
                  <h3 className="text-sm font-bold text-foreground">
                    Material Specification Preferences
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Select your preferred specifications across key architectural trades.
                  </p>

                  <div className="mt-4 space-y-4">
                    {/* Flooring */}
                    <div>
                      <label className="text-xs font-bold text-foreground">Flooring Finish</label>
                      <select
                        value={plan.materialPreferences?.flooring || ""}
                        onChange={(e) => setMaterialPreference("flooring", e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-xs outline-none focus:border-ring focus:ring-2 focus:ring-ring/25"
                      >
                        <option value="">Select flooring specification...</option>
                        {MATERIAL_SPEC_OPTIONS.flooring.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Doors & Windows */}
                    <div>
                      <label className="text-xs font-bold text-foreground">
                        Doors &amp; Windows
                      </label>
                      <select
                        value={plan.materialPreferences?.doorsWindows || ""}
                        onChange={(e) => setMaterialPreference("doorsWindows", e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-xs outline-none focus:border-ring focus:ring-2 focus:ring-ring/25"
                      >
                        <option value="">Select doors &amp; windows specification...</option>
                        {MATERIAL_SPEC_OPTIONS.doorsWindows.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Paint / Finishing */}
                    <div>
                      <label className="text-xs font-bold text-foreground">
                        Paint &amp; Finishing
                      </label>
                      <select
                        value={plan.materialPreferences?.paintFinishing || ""}
                        onChange={(e) => setMaterialPreference("paintFinishing", e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-xs outline-none focus:border-ring focus:ring-2 focus:ring-ring/25"
                      >
                        <option value="">Select paint &amp; wall treatment...</option>
                        {MATERIAL_SPEC_OPTIONS.paintFinishing.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Electrical */}
                    <div>
                      <label className="text-xs font-bold text-foreground">
                        Electrical &amp; Conduiting
                      </label>
                      <select
                        value={plan.materialPreferences?.electrical || ""}
                        onChange={(e) => setMaterialPreference("electrical", e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-xs outline-none focus:border-ring focus:ring-2 focus:ring-ring/25"
                      >
                        <option value="">Select electrical specification...</option>
                        {MATERIAL_SPEC_OPTIONS.electrical.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Plumbing */}
                    <div>
                      <label className="text-xs font-bold text-foreground">
                        Plumbing &amp; Sanitaryware
                      </label>
                      <select
                        value={plan.materialPreferences?.plumbing || ""}
                        onChange={(e) => setMaterialPreference("plumbing", e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-xs outline-none focus:border-ring focus:ring-2 focus:ring-ring/25"
                      >
                        <option value="">Select plumbing and sanitary fittings...</option>
                        {MATERIAL_SPEC_OPTIONS.plumbing.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ========================================================================= */}
            {/* STEP 6: BUDGET & ESTIMATE                                                 */}
            {/* ========================================================================= */}
            {currentStep === "budget" && (
              <div className="space-y-6">
                <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                  <div className="flex items-baseline justify-between border-b border-border/70 pb-4">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-primary">
                        Step 6 of 6
                      </span>
                      <h2 className="text-xl font-bold text-foreground">
                        Budget &amp; Calculation Engine
                      </h2>
                    </div>
                    <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-muted-foreground">
                      Financial Estimates
                    </span>
                  </div>

                  {/* Estimation Method Selection */}
                  <div className="mt-5">
                    <label className="text-xs font-bold uppercase tracking-wider text-foreground">
                      Estimation Method
                    </label>
                    <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => {
                          setMethod("quick");
                          setPreview(null);
                        }}
                        className={`rounded-xl border p-4 text-left transition-all ${
                          method === "quick"
                            ? "border-primary bg-primary/5 ring-1 ring-primary shadow-xs"
                            : "border-border hover:bg-secondary/70"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-foreground">Quick Estimate</span>
                          <span className="rounded bg-secondary px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                            Rate / Sq.Ft
                          </span>
                        </div>
                        <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                          Built-up Area × your entered construction cost per sq.ft.
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setMethod("detailed");
                        }}
                        className={`rounded-xl border p-4 text-left transition-all ${
                          method === "detailed"
                            ? "border-primary bg-primary/5 ring-1 ring-primary shadow-xs"
                            : "border-border hover:bg-secondary/70"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-foreground">
                            Detailed Cost Engine
                          </span>
                          <span className="rounded bg-secondary px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                            Itemized BOQ
                          </span>
                        </div>
                        <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                          Material-by-material breakdown: quantity × selected city rates added up.
                        </p>
                      </button>
                    </div>
                  </div>

                  {/* Total Budget & Rate Inputs */}
                  <div className="mt-6 grid gap-5 sm:grid-cols-2">
                    {method === "quick" && (
                      <div>
                        <label
                          htmlFor="costPerSqft"
                          className="flex items-center justify-between text-xs font-bold text-foreground"
                        >
                          <span>Construction Rate per sq.ft</span>
                          <span className="text-muted-foreground">₹ / sq.ft</span>
                        </label>
                        <div className="relative mt-1.5">
                          <input
                            id="costPerSqft"
                            type="number"
                            inputMode="decimal"
                            min="0"
                            step="any"
                            placeholder="e.g. 1800"
                            value={values.costPerSqft}
                            onChange={(e) => setField("costPerSqft", e.target.value)}
                            className={`w-full rounded-lg border bg-background px-3 py-2 text-sm tabular-nums outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/25 ${
                              errors.costPerSqft
                                ? "border-destructive focus:ring-destructive/25"
                                : "border-input"
                            }`}
                          />
                          <span className="pointer-events-none absolute right-3 top-2.5 text-xs text-muted-foreground">
                            ₹ / sq.ft
                          </span>
                        </div>
                        {errors.costPerSqft && (
                          <p className="mt-1 text-xs font-medium text-destructive">
                            {errors.costPerSqft}
                          </p>
                        )}
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          Enter your agreed or contractor rate per sq.ft.
                        </p>
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="targetBudget"
                        className="flex items-center justify-between text-xs font-bold text-foreground"
                      >
                        <span>Total Target Budget</span>
                        <span className="text-muted-foreground">Optional (₹)</span>
                      </label>
                      <div className="relative mt-1.5">
                        <input
                          id="targetBudget"
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="any"
                          placeholder="e.g. 3500000"
                          value={values.targetBudget}
                          onChange={(e) => setField("targetBudget", e.target.value)}
                          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm tabular-nums outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/25"
                        />
                        <span className="pointer-events-none absolute right-3 top-2.5 text-xs text-muted-foreground">
                          ₹
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        Used to compare your target budget against estimated civil expenses.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Detailed Material Rates Table if Detailed Method */}
                {method === "detailed" && (
                  <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                    <div className="flex items-baseline justify-between">
                      <h3 className="text-base font-bold text-foreground">
                        Material Rates &amp; Quantities
                      </h3>
                      <Link
                        to="/materials"
                        className="text-xs font-semibold text-primary underline"
                      >
                        Manage in Materials &amp; Rates →
                      </Link>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Quantities are derived from your built-up area. Override any row with a manual
                      quantity if you have specific architectural quantities.
                    </p>

                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full min-w-[38rem] border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
                            <th className="py-2 pr-3 font-semibold">Material</th>
                            <th className="py-2 pr-3 font-semibold">Unit</th>
                            <th className="py-2 pr-3 font-semibold">Quantity</th>
                            <th className="py-2 pr-3 font-semibold">Manual Override</th>
                            <th className="py-2 pr-3 font-semibold">Rate</th>
                            <th className="py-2 font-semibold">Source</th>
                          </tr>
                        </thead>
                        <tbody>
                          {MATERIALS.map((material) => {
                            const manual = manualQuantities[material.id] ?? null;
                            const quantity = resolveQuantity(material.id, builtUpNumber, manual);
                            const rate = resolveRate(material.id, locationId, customRates);
                            const draft = qtyDrafts[material.id] ?? "";
                            return (
                              <tr
                                key={material.id}
                                className="border-b border-border/60 align-middle"
                              >
                                <td className="py-2 pr-3 font-medium">{material.label}</td>
                                <td className="py-2 pr-3 text-muted-foreground">{material.unit}</td>
                                <td className="py-2 pr-3 tabular-nums">
                                  {quantity.quantity === null
                                    ? "—"
                                    : formatNumber(quantity.quantity)}
                                </td>
                                <td className="py-2 pr-3">
                                  <input
                                    type="number"
                                    min="0"
                                    step="any"
                                    placeholder="auto"
                                    value={draft}
                                    onChange={(e) =>
                                      setQtyDrafts((prev) => ({
                                        ...prev,
                                        [material.id]: e.target.value,
                                      }))
                                    }
                                    onBlur={() => {
                                      const raw = (draft ?? "").trim();
                                      if (raw === "") {
                                        clearManualQuantity(material.id);
                                        return;
                                      }
                                      const val = Number(raw);
                                      if (Number.isFinite(val) && val > 0) {
                                        setManualQuantity(material.id, val);
                                      }
                                    }}
                                    className="w-20 rounded border border-input bg-background px-2 py-1 text-xs tabular-nums outline-none"
                                  />
                                </td>
                                <td className="py-2 pr-3 tabular-nums font-semibold">
                                  {rate.rate === null ? (
                                    <span className="text-[10px] text-destructive">
                                      Unavailable
                                    </span>
                                  ) : (
                                    formatINR(rate.rate)
                                  )}
                                </td>
                                <td className="py-2 text-[10px] text-muted-foreground">
                                  {rate.sourceLabel}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Navigation & Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
              <button
                type="button"
                onClick={handlePrevStep}
                disabled={currentStepIndex === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border px-4 py-2 text-xs font-bold text-foreground transition-colors hover:bg-secondary disabled:opacity-40"
              >
                <ArrowLeft className="size-3.5" />
                <span>Back</span>
              </button>

              <div className="flex items-center gap-3">
                {currentStepIndex < stepIds.length - 1 ? (
                  <button
                    type="button"
                    onClick={handleNextStep}
                    className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-xs transition-colors hover:bg-primary/90"
                  >
                    <span>Next: {PLANNER_STEPS[currentStepIndex + 1]?.shortLabel}</span>
                    <ArrowRight className="size-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleCalculate}
                    className="inline-flex items-center gap-2 rounded-xl bg-primary px-7 py-3 text-sm font-extrabold text-primary-foreground shadow-md transition-transform active:scale-98 hover:bg-primary/90"
                  >
                    <Calculator className="size-4" />
                    <span>GENERATE HOUSE ESTIMATE</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Live Architectural Preview & Stage Breakdown */}
          <aside className="space-y-5 lg:sticky lg:top-24">
            {/* Live Architectural Blueprint & 3D House Preview */}
            <BlueprintPreview
              plotLength={values.plotLength}
              plotWidth={values.plotWidth}
              plotArea={plotArea}
              builtUpArea={values.builtUpArea}
              quality={values.quality}
              targetBudget={values.targetBudget}
              locationId={locationId}
              plan={plan}
            />

            {/* Engineered Stage Breakdown Layer Card */}
            <StageBreakdownCard totalEstimatedCost={estimatedTotalCost} />

            {/* Formula Reference info */}
            <div className="rounded-xl border border-dashed border-border p-4 text-xs text-muted-foreground leading-relaxed">
              <p className="font-semibold text-foreground">Architectural Cost Verification</p>
              <p className="mt-1">
                Every calculation is re-verified from your exact input dimensions. Preliminary
                figures should be verified by a licensed structural engineer before construction
                tender.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </SiteShell>
  );
}

// Room Stepper sub-component
function RoomStepper({
  label,
  sub,
  icon: Icon,
  value,
  error,
  onChange,
  onIncrement,
  onDecrement,
}: {
  label: string;
  sub: string;
  icon: typeof BedDouble;
  value: string;
  error?: string | undefined;
  onChange: (value: string) => void;
  onIncrement: () => void;
  onDecrement: () => void;
}) {
  return (
    <div
      className={`rounded-xl border p-3.5 transition-all ${
        error ? "border-destructive bg-destructive/5" : "border-border bg-secondary/30"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex size-7 items-center justify-center rounded-md bg-primary/10 text-primary">
            <Icon className="size-4" />
          </div>
          <div>
            <span className="block text-xs font-bold text-foreground">{label}</span>
            <span className="text-[10px] text-muted-foreground">{sub}</span>
          </div>
        </div>

        {/* Stepper buttons */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onDecrement}
            className="flex size-7 items-center justify-center rounded-md border border-border bg-background hover:bg-secondary"
          >
            <Minus className="size-3" />
          </button>
          <input
            type="number"
            min="0"
            max="30"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="0"
            className="w-12 rounded border border-input bg-background py-1 text-center text-xs font-bold tabular-nums"
          />
          <button
            type="button"
            onClick={onIncrement}
            className="flex size-7 items-center justify-center rounded-md border border-border bg-background hover:bg-secondary"
          >
            <Plus className="size-3" />
          </button>
        </div>
      </div>
      {error && <p className="mt-1 text-[11px] font-medium text-destructive">{error}</p>}
    </div>
  );
}
