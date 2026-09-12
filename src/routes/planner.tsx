import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  Calculator,
  ChevronDown,
  Info,
  MapPin,
  RotateCcw,
  Wand2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { SiteShell } from "@/components/site-shell";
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
  setManualQuantity,
  useCustomRates,
  useLocationId,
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
  type FeatureId,
  type HousePlanErrors,
  type HousePlanValues,
  type RoomId,
  type YesNo,
} from "@/lib/estimation/house-plan";

export const Route = createFileRoute("/planner")({
  head: () => ({
    meta: [
      { title: "House Cost Calculator | BUILDWISE AI" },
      {
        name: "description",
        content:
          "Calculate a preliminary house construction cost — a quick estimate from your own rate per sq.ft, or a detailed material-by-material estimate, in Indian rupees.",
      },
      { property: "og:title", content: "House Cost Calculator | BUILDWISE AI" },
      {
        property: "og:description",
        content:
          "Quick or detailed preliminary house construction cost from your own inputs, rates and quantities.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PlannerPage,
});

const inputClass =
  "mt-2 w-full rounded-md border border-input bg-background px-3 py-2 text-sm tabular-nums outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/25";

function PlannerPage() {
  const navigate = useNavigate();
  const locationId = useLocationId();
  const customRates = useCustomRates();
  const manualQuantities = useManualQuantities();

  const [method, setMethod] = useState<EstimationMethod>("quick");
  const [values, setValues] = useState<CalculatorFormValues>({ ...BLANK_FORM });
  const [errors, setErrors] = useState<FieldErrors & DetailedFieldErrors>({});
  const [builtUpWasEstimated, setBuiltUpWasEstimated] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [qtyDrafts, setQtyDrafts] = useState<Partial<Record<MaterialId, string>>>(
    {},
  );
  const [showAssumptions, setShowAssumptions] = useState(false);
  const [preview, setPreview] = useState<DetailedResult | null>(null);
  const [simMaterial, setSimMaterial] = useState<MaterialId | "">("");
  const [simRate, setSimRate] = useState("");
  const [plan, setPlan] = useState<HousePlanValues>(() => createBlankHousePlan());
  const [planErrors, setPlanErrors] = useState<HousePlanErrors>({});
  const [builtUpMode, setBuiltUpMode] = useState<"known" | "estimate" | "">("");

  const plotArea = useMemo(
    () =>
      computePlotArea(
        parseNumber(values.plotLength),
        parseNumber(values.plotWidth),
      ),
    [values.plotLength, values.plotWidth],
  );

  const builtUpNumber = parseNumber(values.builtUpArea);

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

  function handleEstimateBuiltUp() {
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
      setNotice("Enter the plot length and width before estimating built-up area.");
      return;
    }
    const floors = toCount(plan.floors);
    const estimated = estimateBuiltUpFromPlan(plotArea, floors);
    setValues((prev) => ({ ...prev, builtUpArea: String(estimated) }));
    setBuiltUpWasEstimated(true);
    setBuiltUpMode("estimate");
    setErrors((prev) => {
      const next = { ...prev };
      delete next.builtUpArea;
      return next;
    });
    setPreview(null);
    setNotice(
      `Estimated Built-up Area filled in as ${formatArea(estimated)} (Plot Area × ${BUILT_UP_COVERAGE_FACTOR} × ${floors > 0 ? floors : 1} floor${floors > 1 ? "s" : ""}). You can change it.`,
    );
  }

  function setPlanField<K extends keyof HousePlanValues>(
    field: K,
    value: HousePlanValues[K],
  ) {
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
    setNotice(
      "Demo example loaded. Every value is editable — change anything before you analyse.",
    );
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
      setNotice("Please fix the highlighted fields and calculate again.");
      return null;
    }
    const quality = values.quality as QualityTier;
    return computeDetailedEstimate({
      project: {
        plotLength: parseNumber(values.plotLength),
        plotWidth: parseNumber(values.plotWidth),
        plotArea,
        builtUpArea: parseNumber(values.builtUpArea) as number,
        builtUpAreaWasEstimated: builtUpWasEstimated,
        quality,
        qualityLabel:
          QUALITY_OPTIONS.find((q) => q.id === quality)?.label ?? "Not selected",
        locationId,
        locationLabel: getLocation(locationId)?.label ?? "Not selected",
        targetBudget: parseNumber(values.targetBudget),
      },
      locationId,
      customRates,
      manualQuantities,
    });
  }

  function handleCalculate() {
    const nextPlanErrors = validateHousePlan(plan);
    setPlanErrors(nextPlanErrors);
    const planIsValid = Object.keys(nextPlanErrors).length === 0;

    if (method === "quick") {
      const { errors: nextErrors, result } = calculateEstimate(values, {
        builtUpAreaWasEstimated: builtUpWasEstimated,
      });
      setErrors(nextErrors);
      if (!result || !planIsValid) {
        setNotice("Please fix the highlighted fields and analyse again.");
        return;
      }
      setHousePlan(snapshotHousePlan(plan));
      setCalculationResult(result);
      setNotice(null);
      navigate({ to: "/results" });
      return;
    }

    const result = buildDetailed();
    if (!result) return;
    if (!planIsValid) {
      setNotice("Please fix the highlighted fields and analyse again.");
      return;
    }
    setHousePlan(snapshotHousePlan(plan));
    setDetailedResult(result);
    setPreview(result);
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

  /** Clears absolutely everything, on screen and in the session. */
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
    resetSession();
    setNotice("Everything cleared. This is a completely blank new calculation.");
  }

  const simulation = useMemo(() => {
    if (!preview || simMaterial === "") return null;
    const rate = Number(simRate.trim());
    if (simRate.trim() === "" || !Number.isFinite(rate) || rate <= 0) return null;
    return simulatePriceImpact(preview, simMaterial, rate);
  }, [preview, simMaterial, simRate]);

  return (
    <SiteShell>
      <div className="border-b border-border bg-navy text-navy-foreground">
        <div className="mx-auto w-full max-w-6xl px-5 py-12">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            House cost calculator
          </p>
          <h1 className="mt-3 text-3xl font-bold sm:text-4xl">
            Describe your house, we do the arithmetic
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-navy-foreground/75 sm:text-base">
            Every field starts blank on purpose. The rate used is the one you
            enter — nothing is assumed on your behalf.
          </p>
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-6xl gap-8 px-5 py-10 lg:grid-cols-[1fr_20rem] lg:items-start">
        <div className="space-y-6">
          {/* Progress + demo controls */}
          <section className="rounded-xl border border-border bg-card p-5">
            <ol className="flex flex-wrap items-center gap-x-2 gap-y-2 text-xs font-semibold uppercase tracking-[0.12em]">
              {PLANNER_STEPS.map((step, i) => {
                const done = stepDone[step.id];
                return (
                  <li key={step.id} className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 transition-colors ${
                        done
                          ? "bg-primary text-primary-foreground"
                          : "bg-secondary text-muted-foreground"
                      }`}
                    >
                      {done ? (
                        <Check className="size-3.5" />
                      ) : (
                        <span className="tabular-nums">{i + 1}</span>
                      )}
                      {step.label}
                    </span>
                    {i < PLANNER_STEPS.length - 1 && (
                      <span className="text-muted-foreground/50">→</span>
                    )}
                  </li>
                );
              })}
            </ol>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleLoadDemo}
                className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-xs font-semibold transition-colors hover:bg-secondary"
              >
                <Wand2 className="size-3.5" />
                Load Demo Example
              </button>
              <button
                type="button"
                onClick={handleResetToBlank}
                className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-xs font-semibold transition-colors hover:bg-secondary"
              >
                <RotateCcw className="size-3.5" />
                Reset Form
              </button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Demo values appear only when you press Load Demo Example. Nothing is
              pre-filled otherwise.
            </p>
          </section>

          {/* Method */}
          <section className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-lg font-semibold">Estimation method</h2>
              <span className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
                Module
              </span>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <MethodCard
                selected={method === "quick"}
                title="Quick estimate"
                body="Built-up Area × your own construction cost per sq.ft. Unchanged from before."
                onClick={() => {
                  setMethod("quick");
                  setPreview(null);
                  setNotice(null);
                }}
              />
              <MethodCard
                selected={method === "detailed"}
                title="Detailed cost estimate"
                body="Material by material: quantity × selected rate, added up. Does not use the per sq.ft rate."
                onClick={() => {
                  setMethod("detailed");
                  setNotice(null);
                }}
              />
            </div>
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              {method === "quick" ? QUICK_METHOD_NOTE : DETAILED_METHOD_NOTE}
            </p>
          </section>

          {/* Plot */}
          <section className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-lg font-semibold">Plot dimensions</h2>
              <span className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
                Module
              </span>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Plot Area is calculated as Length × Width.
            </p>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <Field
                id="plotLength"
                label="Plot length"
                unit="ft"
                value={values.plotLength}
                error={errors.plotLength}
                onChange={(v) => setField("plotLength", v)}
              />
              <Field
                id="plotWidth"
                label="Plot width"
                unit="ft"
                value={values.plotWidth}
                error={errors.plotWidth}
                onChange={(v) => setField("plotWidth", v)}
              />
            </div>

            <div className="mt-5 rounded-lg bg-secondary px-4 py-3 text-sm">
              <span className="text-muted-foreground">Plot Area</span>{" "}
              <span className="font-semibold tabular-nums">
                {plotArea === null ? "—" : formatArea(plotArea)}
              </span>
            </div>
          </section>

          {/* Built-up */}
          <section className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-lg font-semibold">Built-up area</h2>
              <span className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
                Module
              </span>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Enter your own built-up area. Nothing is filled in unless you press
              the button below.
            </p>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <Field
                id="builtUpArea"
                label={
                  builtUpWasEstimated ? "Estimated Built-up Area" : "Built-up area"
                }
                unit="sq.ft"
                value={values.builtUpArea}
                error={errors.builtUpArea}
                onChange={(v) => setField("builtUpArea", v)}
                hint={
                  builtUpWasEstimated
                    ? `Estimated from Plot Area × ${BUILT_UP_COVERAGE_FACTOR}. Edit it freely.`
                    : "The chargeable construction area."
                }
              />
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={handleEstimateBuiltUp}
                  className="inline-flex items-center gap-2 rounded-md border border-primary/40 bg-primary/5 px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary/10"
                >
                  <Wand2 className="size-4" />
                  Estimate Built-up Area
                </button>
              </div>
            </div>
          </section>

          {/* Quality */}
          <section className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-lg font-semibold">Construction quality</h2>
              <span className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
                Module
              </span>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Recorded for reference only. No tier carries a hidden rate — your
              own cost per sq.ft is always what gets used.
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {QUALITY_OPTIONS.map((option) => {
                const selected = values.quality === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setField("quality", option.id as QualityTier)}
                    className={`rounded-lg border p-4 text-left transition-colors ${
                      selected
                        ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                        : "border-border hover:bg-secondary"
                    }`}
                  >
                    <span className="text-sm font-semibold">{option.label}</span>
                    <span className="mt-1.5 block text-xs leading-relaxed text-muted-foreground">
                      {option.description}
                    </span>
                  </button>
                );
              })}
            </div>
            {errors.quality && (
              <p className="mt-3 text-xs font-medium text-destructive">
                {errors.quality}
              </p>
            )}
          </section>

          {/* Cost & budget */}
          <section className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-lg font-semibold">Your rate and budget</h2>
              <span className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
                Module
              </span>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Values in Indian rupees, taken exactly as you enter them.
            </p>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              {method === "quick" && (
                <Field
                  id="costPerSqft"
                  label="Construction cost per sq.ft"
                  unit="₹ / sq.ft"
                  value={values.costPerSqft}
                  error={errors.costPerSqft}
                  onChange={(v) => setField("costPerSqft", v)}
                  hint="Your own rate. Fully editable."
                />
              )}
              <Field
                id="targetBudget"
                label="Target budget"
                unit="₹"
                value={values.targetBudget}
                error={errors.targetBudget}
                onChange={(v) => setField("targetBudget", v)}
                hint="Optional. Used to compare against the estimate."
              />
            </div>
            {method === "detailed" && (
              <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                The cost per sq.ft field belongs to the quick method only. A
                detailed estimate never uses it, so the two can never be counted
                together.
              </p>
            )}
          </section>

          {/* Detailed: location, materials, quantities */}
          {method === "detailed" && (
            <>
              <section className="rounded-xl border border-border bg-card p-6">
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className="text-lg font-semibold">Location and rates</h2>
                  <span className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
                    Module
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  Location picks the reference rate set. Any custom rate you saved
                  overrides it.
                </p>
                <div className="mt-5 max-w-sm">
                  <label
                    htmlFor="planner-location"
                    className="flex items-center gap-1.5 text-sm font-medium"
                  >
                    <MapPin className="size-3.5 text-primary" />
                    Location
                  </label>
                  <select
                    id="planner-location"
                    value={locationId}
                    onChange={(e) => {
                      setLocationId(e.target.value);
                      setPreview(null);
                    }}
                    className={inputClass}
                  >
                    {LOCATIONS.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="mt-4 text-xs text-muted-foreground">
                  Reference rates are indicative planning figures, not live city
                  prices. Verify locally.{" "}
                  <Link to="/materials" className="font-medium text-primary underline">
                    Manage rates in Materials &amp; Rates
                  </Link>
                </p>
              </section>

              <section className="rounded-xl border border-border bg-card p-6">
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className="text-lg font-semibold">Materials and quantities</h2>
                  <span className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
                    Module
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  Quantities are estimated from your built-up area. Enter a
                  quantity to override any line — a manual quantity always wins.
                </p>

                <div className="mt-5 overflow-x-auto">
                  <table className="w-full min-w-[46rem] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-border text-xs uppercase tracking-[0.12em] text-muted-foreground">
                        <th className="py-2 pr-4 font-semibold">Material</th>
                        <th className="py-2 pr-4 font-semibold">Unit</th>
                        <th className="py-2 pr-4 font-semibold">Quantity</th>
                        <th className="py-2 pr-4 font-semibold">Manual override</th>
                        <th className="py-2 pr-4 font-semibold">Rate</th>
                        <th className="py-2 font-semibold">Source</th>
                      </tr>
                    </thead>
                    <tbody>
                      {MATERIALS.map((material) => {
                        const manual = manualQuantities[material.id] ?? null;
                        const quantity = resolveQuantity(
                          material.id,
                          builtUpNumber,
                          manual,
                        );
                        const rate = resolveRate(material.id, locationId, customRates);
                        const draft = qtyDrafts[material.id] ?? "";
                        return (
                          <tr
                            key={material.id}
                            className="border-b border-border/60 align-middle"
                          >
                            <td className="py-2.5 pr-4 font-medium">
                              {material.label}
                            </td>
                            <td className="py-2.5 pr-4 text-muted-foreground">
                              {material.unit}
                            </td>
                            <td className="py-2.5 pr-4 tabular-nums">
                              {quantity.quantity === null
                                ? "—"
                                : formatNumber(quantity.quantity)}
                              <span className="ml-2 text-xs text-muted-foreground">
                                {quantity.sourceLabel}
                              </span>
                            </td>
                            <td className="py-2.5 pr-4">
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number"
                                  inputMode="decimal"
                                  min="0"
                                  step="any"
                                  aria-label={`Manual quantity for ${material.label}`}
                                  value={draft}
                                  onChange={(e) =>
                                    setQtyDrafts((prev) => ({
                                      ...prev,
                                      [material.id]: e.target.value,
                                    }))
                                  }
                                  onBlur={() => {
                                    const raw = draft.trim();
                                    setPreview(null);
                                    if (raw === "") {
                                      clearManualQuantity(material.id);
                                      return;
                                    }
                                    const value = Number(raw);
                                    if (Number.isFinite(value) && value > 0) {
                                      setManualQuantity(material.id, value);
                                    }
                                  }}
                                  className="w-24 rounded-md border border-input bg-background px-2 py-1.5 text-sm tabular-nums outline-none focus:border-ring focus:ring-2 focus:ring-ring/25"
                                />
                                {manual !== null && (
                                  <button
                                    type="button"
                                    aria-label={`Clear manual quantity for ${material.label}`}
                                    onClick={() => {
                                      clearManualQuantity(material.id);
                                      setQtyDrafts((prev) => ({
                                        ...prev,
                                        [material.id]: "",
                                      }));
                                      setPreview(null);
                                    }}
                                    className="rounded border border-border px-1.5 py-1 text-xs text-muted-foreground hover:bg-secondary"
                                  >
                                    <RotateCcw className="size-3" />
                                  </button>
                                )}
                              </div>
                            </td>
                            <td className="py-2.5 pr-4 tabular-nums">
                              {rate.rate === null ? (
                                <span className="text-xs font-medium text-destructive">
                                  {RATE_UNAVAILABLE_MESSAGE}
                                </span>
                              ) : (
                                formatINR(rate.rate)
                              )}
                            </td>
                            <td className="py-2.5 text-xs text-muted-foreground">
                              {rate.sourceLabel}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <button
                  type="button"
                  onClick={() => setShowAssumptions((v) => !v)}
                  aria-expanded={showAssumptions}
                  className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-primary"
                >
                  <ChevronDown
                    className={`size-4 transition-transform ${showAssumptions ? "rotate-180" : ""}`}
                  />
                  {showAssumptions ? "Hide" : "Show"} quantity assumptions
                </button>
                {showAssumptions && (
                  <div className="mt-3 space-y-2 rounded-lg bg-secondary p-4 text-xs leading-relaxed text-muted-foreground">
                    <p className="font-medium text-foreground">
                      {QUANTITY_ENGINE_NOTE}
                    </p>
                    {QUANTITY_COEFFICIENTS.map((c) => (
                      <p key={c.materialId}>• {c.assumption}</p>
                    ))}
                  </div>
                )}
              </section>

              {/* Preview & simulator */}
              <section className="rounded-xl border border-border bg-card p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-4">
                  <h2 className="text-lg font-semibold">
                    Price impact simulator
                  </h2>
                  <button
                    type="button"
                    onClick={handlePreview}
                    className="rounded-md border border-border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-secondary"
                  >
                    Recalculate from current values
                  </button>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  See what a different rate for one material would do to the
                  total. Nothing is saved — your estimate is untouched.
                </p>

                {!preview ? (
                  <p className="mt-4 text-sm text-muted-foreground">
                    Press “Recalculate from current values” (or Calculate
                    Estimate) to build a detailed estimate first.
                  </p>
                ) : (
                  <>
                    <p className="mt-4 text-sm">
                      Current detailed total:{" "}
                      <span className="font-semibold tabular-nums">
                        {formatINR(preview.totalCost)}
                      </span>{" "}
                      from {preview.stats.includedCount} included components.
                    </p>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="sim-material" className="text-sm font-medium">
                          Material
                        </label>
                        <select
                          id="sim-material"
                          value={simMaterial}
                          onChange={(e) =>
                            setSimMaterial(e.target.value as MaterialId | "")
                          }
                          className={inputClass}
                        >
                          <option value="">Choose a material</option>
                          {MATERIALS.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="sim-rate" className="text-sm font-medium">
                          New rate (₹ per unit)
                        </label>
                        <input
                          id="sim-rate"
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="any"
                          value={simRate}
                          onChange={(e) => setSimRate(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                    </div>

                    {simulation && (
                      <div className="mt-5 grid gap-3 sm:grid-cols-4">
                        <MiniStat
                          label="Old total"
                          value={formatINR(simulation.oldTotal)}
                        />
                        <MiniStat
                          label="New total"
                          value={formatINR(simulation.newTotal)}
                        />
                        <MiniStat
                          label="Difference"
                          value={formatINR(simulation.difference)}
                          tone={
                            simulation.difference > 0
                              ? "text-destructive"
                              : simulation.difference < 0
                                ? "text-primary"
                                : undefined
                          }
                        />
                        <MiniStat
                          label="Change"
                          value={`${simulation.percentChange > 0 ? "+" : ""}${formatNumber(simulation.percentChange)}%`}
                        />
                        {simulation.message && (
                          <p className="sm:col-span-4 text-xs text-muted-foreground">
                            {simulation.message}
                          </p>
                        )}
                      </div>
                    )}
                  </>
                )}
              </section>
            </>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCalculate}
              className="inline-flex items-center gap-2 rounded-md bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <Calculator className="size-4" />
              Calculate Estimate
            </button>
            <button
              type="button"
              onClick={handleResetToBlank}
              className="inline-flex items-center gap-2 rounded-md border border-destructive/40 bg-destructive/5 px-4 py-2 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/10"
            >
              <RotateCcw className="size-4" />
              Reset to blank
            </button>
          </div>
          <p className="text-xs text-muted-foreground">
            Reset to blank clears every input, every custom rate, every manual
            quantity, the audit and the results.
          </p>

          {notice && <p className="text-sm text-muted-foreground">{notice}</p>}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="text-base font-semibold">How the estimate works</h2>
            <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
              <li>Plot Area = Length × Width</li>
              {method === "quick" ? (
                <li>Estimated Cost = Built-up Area × Your rate</li>
              ) : (
                <>
                  <li>Component Cost = Quantity × Selected rate</li>
                  <li>Estimated Cost = sum of included components</li>
                </>
              )}
              <li>Difference = Target Budget − Estimated Cost</li>
            </ul>
            <p className="mt-4 flex gap-2 text-sm leading-relaxed text-muted-foreground">
              <Info className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>
                Every press of Calculate Estimate recomputes from the values on
                screen at that moment.
              </span>
            </p>
          </div>

          <div className="rounded-xl border border-dashed border-border p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Disclaimer
            </p>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              {method === "detailed" ? MATERIALS_DISCLAIMER : ESTIMATE_DISCLAIMER}
            </p>
          </div>
        </aside>
      </div>
    </SiteShell>
  );
}

function MethodCard({
  selected,
  title,
  body,
  onClick,
}: {
  selected: boolean;
  title: string;
  body: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`rounded-lg border p-4 text-left transition-colors ${
        selected
          ? "border-primary bg-primary/5 ring-2 ring-primary/20"
          : "border-border hover:bg-secondary"
      }`}
    >
      <span className="text-sm font-semibold">{title}</span>
      <span className="mt-1.5 block text-xs leading-relaxed text-muted-foreground">
        {body}
      </span>
    </button>
  );
}

function MiniStat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: string | undefined;
}) {
  return (
    <div className="rounded-lg border border-border p-3">
      <p className="text-[0.65rem] uppercase tracking-[0.12em] text-muted-foreground">
        {label}
      </p>
      <p className={`mt-1 text-sm font-semibold tabular-nums ${tone ?? ""}`}>
        {value}
      </p>
    </div>
  );
}

function Field({
  id,
  label,
  unit,
  value,
  error,
  hint,
  onChange,
}: {
  id: string;
  label: string;
  unit: string;
  value: string;
  error?: string | undefined;
  hint?: string | undefined;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        <span className="text-xs text-muted-foreground">{unit}</span>
      </div>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min="0"
        step="any"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error)}
        className={`${inputClass} ${error ? "border-destructive focus:border-destructive focus:ring-destructive/25" : ""}`}
      />
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-destructive">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
