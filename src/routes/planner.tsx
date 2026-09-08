import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Calculator, Info, RotateCcw, Wand2 } from "lucide-react";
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
  parseNumber,
  type CalculatorField,
  type CalculatorFormValues,
  type FieldErrors,
  type QualityTier,
} from "@/lib/estimation/calculator";
import { ESTIMATE_DISCLAIMER } from "@/lib/estimation/foundation";
import { setCalculationResult } from "@/lib/estimation/store";

export const Route = createFileRoute("/planner")({
  head: () => ({
    meta: [
      { title: "House Cost Calculator | BUILDWISE AI" },
      {
        name: "description",
        content:
          "Calculate a preliminary house construction cost from your plot size, built-up area, quality and your own cost per sq.ft, in Indian rupees.",
      },
      { property: "og:title", content: "House Cost Calculator | BUILDWISE AI" },
      {
        property: "og:description",
        content:
          "Preliminary house construction cost from your own inputs and your own rate per sq.ft.",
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
  const [values, setValues] = useState<CalculatorFormValues>({ ...BLANK_FORM });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [builtUpWasEstimated, setBuiltUpWasEstimated] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const plotArea = useMemo(
    () =>
      computePlotArea(
        parseNumber(values.plotLength),
        parseNumber(values.plotWidth),
      ),
    [values.plotLength, values.plotWidth],
  );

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
  }

  function handleEstimateBuiltUp() {
    if (plotArea === null) {
      setErrors((prev) => {
        const next: FieldErrors = { ...prev };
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
    const estimated = estimateBuiltUpArea(plotArea);
    setValues((prev) => ({ ...prev, builtUpArea: String(estimated) }));
    setBuiltUpWasEstimated(true);
    setErrors((prev) => {
      const next = { ...prev };
      delete next.builtUpArea;
      return next;
    });
    setNotice(
      `Estimated Built-up Area filled in as ${formatArea(estimated)} (Plot Area × ${BUILT_UP_COVERAGE_FACTOR}). You can change it.`,
    );
  }

  function handleCalculate() {
    const { errors: nextErrors, result } = calculateEstimate(values, {
      builtUpAreaWasEstimated: builtUpWasEstimated,
    });
    setErrors(nextErrors);
    if (!result) {
      setNotice("Please fix the highlighted fields and calculate again.");
      return;
    }
    setCalculationResult(result);
    setNotice(null);
    navigate({ to: "/results" });
  }

  function handleReset() {
    setValues({ ...BLANK_FORM });
    setErrors({});
    setBuiltUpWasEstimated(false);
    setNotice(null);
    setCalculationResult(null);
  }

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
              <Field
                id="costPerSqft"
                label="Construction cost per sq.ft"
                unit="₹ / sq.ft"
                value={values.costPerSqft}
                error={errors.costPerSqft}
                onChange={(v) => setField("costPerSqft", v)}
                hint="Your own rate. Fully editable."
              />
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
          </section>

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
              onClick={handleReset}
              className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-2 text-sm font-medium transition-colors hover:bg-secondary"
            >
              <RotateCcw className="size-4" />
              New calculation
            </button>
          </div>

          {notice && (
            <p className="text-sm text-muted-foreground">{notice}</p>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="text-base font-semibold">How the estimate works</h2>
            <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
              <li>Plot Area = Length × Width</li>
              <li>Estimated Cost = Built-up Area × Your rate</li>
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
              {ESTIMATE_DISCLAIMER}
            </p>
          </div>
        </aside>
      </div>
    </SiteShell>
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
