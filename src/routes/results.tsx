import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ChevronDown,
  MapPin,
  Compass,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Layers,
  Calculator,
  Building,
  Car,
  Wrench,
  Check,
  BarChart3,
  Sparkles,
  FileText,
} from "lucide-react";
import { useState, useMemo } from "react";
import { SiteShell } from "@/components/site-shell";
import {
  RESULTS_DISCLAIMER,
  formatArea,
  formatINR,
  formatNumber,
} from "@/lib/estimation/calculator";
import {
  DETAILED_METHOD_NOTE,
  QUICK_METHOD_NOTE,
  computeDetailedEstimate,
  type DetailedResult,
} from "@/lib/estimation/detailed";
import { DEFAULT_LOCATION_ID, MATERIALS_DISCLAIMER } from "@/lib/estimation/materials";
import { QUANTITIES_NOTE, estimateMaterialQuantities } from "@/lib/estimation/material-quantities";
import {
  useCalculationResult,
  useDetailedResult,
  useSelectedLocation,
  useHousePlan,
} from "@/lib/estimation/store";
import { EstimateAnalytics } from "@/components/results/estimate-analytics";
import { AiRecommendationsCard } from "@/components/results/ai-recommendations";
import { ReportsModule } from "@/components/results/reports-module";
import { StructuredBreakdown } from "@/components/results/structured-breakdown";

export const Route = createFileRoute("/results")({
  head: () => ({
    meta: [
      { title: "Estimate Results | BUILDWISE AI" },
      {
        name: "description",
        content:
          "Your preliminary house construction estimate: project summary, cost summary, material breakdown, quantities, rate sources, budget comparison and a full calculation audit.",
      },
      { property: "og:title", content: "Estimate Results | BUILDWISE AI" },
      {
        property: "og:description",
        content:
          "Preliminary house construction estimate with material breakdown and a full input-to-result audit trail.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResultsPage,
});

function MultiFloorAreaCard({
  plotLength,
  plotWidth,
  plotArea,
  builtUpAreaPerFloor,
  floors,
  totalBuiltUpArea,
}: {
  plotLength: number | null;
  plotWidth: number | null;
  plotArea: number | null;
  builtUpAreaPerFloor: number;
  floors: number;
  totalBuiltUpArea: number;
}) {
  const safeFloors = Math.max(1, floors);
  const safePerFloor =
    builtUpAreaPerFloor > 0 ? builtUpAreaPerFloor : Math.round(totalBuiltUpArea / safeFloors);

  return (
    <div className="rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/10 via-primary/5 to-background p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-primary/15 pb-3">
        <div className="flex items-center gap-2">
          <Layers className="size-4 text-primary" />
          <h3 className="text-sm font-bold uppercase tracking-wider text-primary">
            Multi-Floor Built-up Area &amp; Structural Verification
          </h3>
        </div>
        <span className="rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-bold text-primary">
          Chargeable Area Guarantee
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-border/80 bg-background/80 p-3.5 shadow-2xs">
          <span className="text-[11px] font-semibold text-muted-foreground">Plot Area</span>
          <p className="mt-1 text-lg font-bold text-foreground tabular-nums">
            {plotArea ? formatArea(plotArea) : "—"}
          </p>
          {plotLength && plotWidth ? (
            <span className="text-[10px] text-muted-foreground">
              {formatNumber(plotLength)} ft × {formatNumber(plotWidth)} ft
            </span>
          ) : (
            <span className="text-[10px] text-muted-foreground">Entered footprint</span>
          )}
        </div>

        <div className="rounded-xl border border-border/80 bg-background/80 p-3.5 shadow-2xs">
          <span className="text-[11px] font-semibold text-muted-foreground">
            Built-up Area / Floor
          </span>
          <p className="mt-1 text-lg font-bold text-foreground tabular-nums">
            {formatArea(safePerFloor)}
          </p>
          <span className="text-[10px] text-muted-foreground">Per floor slab coverage</span>
        </div>

        <div className="rounded-xl border border-border/80 bg-background/80 p-3.5 shadow-2xs">
          <span className="text-[11px] font-semibold text-muted-foreground">Number of Floors</span>
          <p className="mt-1 text-lg font-bold text-foreground tabular-nums">
            {safeFloors} Floor{safeFloors > 1 ? "s" : ""}
          </p>
          <span className="text-[10px] text-muted-foreground">
            {safeFloors === 1 ? "Ground floor only" : `G + ${safeFloors - 1} structure`}
          </span>
        </div>

        <div className="rounded-xl border border-primary/30 bg-primary/10 p-3.5 shadow-2xs">
          <span className="text-[11px] font-bold text-primary">TOTAL BUILT-UP AREA</span>
          <p className="mt-1 text-lg font-extrabold text-primary tabular-nums">
            {formatArea(totalBuiltUpArea)}
          </p>
          <span className="text-[10px] font-medium text-primary/80">Chargeable construction</span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/20 bg-background/90 px-4 py-3 text-xs">
        <div className="flex items-center gap-2">
          <Calculator className="size-4 text-primary" />
          <span className="font-bold text-foreground">Calculation:</span>
          <span className="font-bold text-primary tabular-nums">
            {formatArea(safePerFloor)} × {safeFloors} = {formatArea(totalBuiltUpArea)}
          </span>
        </div>
        <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
          ✓ Cost estimation strictly uses the full {formatArea(totalBuiltUpArea)} across all floors
        </span>
      </div>
    </div>
  );
}

function ResultsPage() {
  const quickResult = useCalculationResult();
  const detailed = useDetailedResult();

  const effectiveDetailed = useMemo(() => {
    if (detailed) return detailed;
    if (!quickResult) return null;
    const { inputs } = quickResult;
    const floors = Number(inputs.floors) || 1;
    const builtUpAreaPerFloor =
      Number(inputs.builtUpAreaPerFloor) ||
      (inputs.builtUpArea ? Math.round(inputs.builtUpArea / floors) : 0);
    const totalBuiltUpArea = inputs.builtUpArea;

    return computeDetailedEstimate({
      project: {
        plotLength: inputs.plotLength,
        plotWidth: inputs.plotWidth,
        plotArea: quickResult.plotArea,
        floors,
        builtUpAreaPerFloor,
        totalBuiltUpArea,
        builtUpArea: totalBuiltUpArea,
        quality: inputs.quality,
        qualityLabel: inputs.qualityLabel,
        locationId: DEFAULT_LOCATION_ID,
        locationLabel: "National average (India)",
        targetBudget: inputs.targetBudget,
      },
      locationId: DEFAULT_LOCATION_ID,
    });
  }, [detailed, quickResult]);

  if (effectiveDetailed) return <DetailedResults result={effectiveDetailed} />;

  return (
    <SiteShell>
      <div className="mx-auto w-full max-w-3xl px-5 py-20 text-center">
        <h1 className="text-3xl font-bold">No estimate yet</h1>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          Fill in the calculator and press Calculate Estimate. Your results will appear here, built
          entirely from the values you entered.
        </p>
        <Link
          to="/planner"
          className="mt-8 inline-flex rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Open the calculator
        </Link>
      </div>
    </SiteShell>
  );
}

/* ------------------------------------------------------------------ */
/* Detailed results                                                    */
/* ------------------------------------------------------------------ */

function DetailedResults({ result }: { result: DetailedResult }) {
  const [showAudit, setShowAudit] = useState(false);
  const { project, stats } = result;

  const statusTone =
    result.budgetStatus === "above"
      ? "text-destructive"
      : result.budgetStatus === "below" || result.budgetStatus === "within"
        ? "text-primary"
        : "text-muted-foreground";

  const projectRows: [string, string][] = [
    ["Plot length", project.plotLength === null ? "—" : `${formatNumber(project.plotLength)} ft`],
    ["Plot width", project.plotWidth === null ? "—" : `${formatNumber(project.plotWidth)} ft`],
    ["Plot area", project.plotArea === null ? "—" : formatArea(project.plotArea)],
    [
      "Built-up area (per floor)",
      formatArea(result.builtUpAreaPerFloor || result.totalBuiltUpArea),
    ],
    ["Number of floors", `${result.floors} floor${result.floors > 1 ? "s" : ""}`],
    [
      "Total built-up area (all floors)",
      formatArea(result.totalBuiltUpArea || project.builtUpArea),
    ],
    ["Construction quality", project.qualityLabel],
    ["Location", project.locationLabel],
    [
      "Target budget",
      project.targetBudget === null ? "Not entered" : formatINR(project.targetBudget),
    ],
  ];

  return (
    <SiteShell>
      <div className="border-b border-border bg-navy text-navy-foreground">
        <div className="mx-auto w-full max-w-6xl px-5 py-12">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
                Preliminary estimate · Analytics &amp; BOQ Dashboard
              </p>
              <h1 className="mt-3 text-3xl font-bold sm:text-4xl">{formatINR(result.totalCost)}</h1>
              <p className="mt-3 text-sm text-navy-foreground/75">
                {formatArea(result.totalBuiltUpArea)} Total Area ({result.floors} Floors) ·{" "}
                {formatINR(result.effectiveCostPerSqft)} / sq.ft · {project.qualityLabel} quality ·{" "}
                {project.locationLabel}
              </p>
            </div>
            <div className="rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-right backdrop-blur-xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                Chargeable Unit Rate
              </span>
              <p className="text-xl font-bold text-white tabular-nums">
                {formatINR(result.effectiveCostPerSqft)} / sq.ft
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-6xl space-y-8 px-5 py-10">
        <BackLink />

        {/* MULTI-FLOOR AREA VERIFICATION CARD */}
        <MultiFloorAreaCard
          plotLength={project.plotLength}
          plotWidth={project.plotWidth}
          plotArea={project.plotArea}
          builtUpAreaPerFloor={result.builtUpAreaPerFloor}
          floors={result.floors}
          totalBuiltUpArea={result.totalBuiltUpArea}
        />

        {/* SPECIFICATION-AWARE 26-CATEGORY ESTIMATE & APPROXIMATE TIMELINE */}
        {result.structuredResult && result.timeline && (
          <StructuredBreakdown
            structuredResult={result.structuredResult}
            timeline={result.timeline}
            floors={result.floors}
            totalBuiltUpArea={result.totalBuiltUpArea}
            locationLabel={project.locationLabel}
            qualityLabel={project.qualityLabel}
          />
        )}

        {/* ESTIMATE ANALYTICS — 6 CORE VISUALIZATION GRAPHS */}
        <EstimateAnalytics result={result} />

        {/* AI RECOMMENDATIONS & VALUE ENGINEERING */}
        <AiRecommendationsCard result={result} />

        {/* COST SUMMARY CARDS */}
        <div className="grid gap-4 sm:grid-cols-4">
          <SummaryCard label="Estimated cost" value={formatINR(result.totalCost)} />
          <SummaryCard
            label="Cost per sq.ft"
            value={result.costPerSqft === null ? "—" : `${formatINR(result.costPerSqft)} / sq.ft`}
          />
          <SummaryCard
            label="Highest component"
            value={stats.highest ? stats.highest.label : "—"}
            note={stats.highest ? formatINR(stats.highest.cost) : undefined}
          />
          <SummaryCard
            label="Lowest component"
            value={stats.lowest ? stats.lowest.label : "—"}
            note={stats.lowest ? formatINR(stats.lowest.cost) : undefined}
          />
        </div>

        {/* FLOOR-BY-FLOOR COST BREAKDOWN */}
        {result.floorBreakdown && result.floorBreakdown.length > 0 && (
          <Section
            title="Floor-by-Floor Construction Cost Breakdown"
            subtitle="Segregated structural, civil, finishing, and feature costs across individual floor slabs."
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[46rem] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs uppercase tracking-[0.12em] text-muted-foreground">
                    <th className="py-2.5 pr-4 font-semibold">Floor Level</th>
                    <th className="py-2.5 pr-4 font-semibold">Built-up Area</th>
                    <th className="py-2.5 pr-4 font-semibold">RCC &amp; Civil Frame</th>
                    <th className="py-2.5 pr-4 font-semibold">Finishing &amp; Services</th>
                    <th className="py-2.5 pr-4 font-semibold">Level Features</th>
                    <th className="py-2.5 font-semibold text-right">Floor Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {result.floorBreakdown.map((fl) => (
                    <tr key={fl.floorIndex} className="border-b border-border/60 align-middle">
                      <td className="py-3 pr-4 font-bold text-foreground">
                        {fl.name}
                        {fl.floorIndex === 0 && (
                          <span className="ml-2 rounded bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                            Plinth &amp; Foundation Base
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-4 tabular-nums font-semibold">
                        {formatArea(fl.builtUpArea)}
                      </td>
                      <td className="py-3 pr-4 tabular-nums text-muted-foreground">
                        {formatINR(fl.civilCost)}
                      </td>
                      <td className="py-3 pr-4 tabular-nums text-muted-foreground">
                        {formatINR(fl.finishingCost)}
                      </td>
                      <td className="py-3 pr-4 tabular-nums text-muted-foreground">
                        {fl.featuresCost > 0 ? formatINR(fl.featuresCost) : "—"}
                      </td>
                      <td className="py-3 font-bold tabular-nums text-right text-primary">
                        {formatINR(fl.subtotal)}
                      </td>
                    </tr>
                  ))}
                  {/* Shared Infrastructure & Site Development */}
                  {result.sharedWorks && result.sharedWorks.length > 0 && (
                    <tr key="shared-infra" className="border-b border-border/60 bg-muted/20">
                      <td colSpan={2} className="py-3 pr-4 font-medium text-foreground">
                        Shared Site Infrastructure &amp; Foundation
                        <span className="block text-xs text-muted-foreground">
                          {result.sharedWorks.map((s) => s.name).join(" · ")}
                        </span>
                      </td>
                      <td colSpan={3} className="py-3 pr-4 text-xs text-muted-foreground">
                        Site excavation, plinth protection, underground sump, overhead tank &amp;
                        utilities
                      </td>
                      <td className="py-3 font-bold tabular-nums text-right text-foreground">
                        {formatINR(result.sharedWorks.reduce((acc, s) => acc + s.cost, 0))}
                      </td>
                    </tr>
                  )}
                  {/* Contingency / Supervision */}
                  {result.contingencyCost > 0 && (
                    <tr key="contingency-reserve" className="border-b border-border/60 bg-muted/20">
                      <td
                        colSpan={5}
                        className="py-2.5 pr-4 text-xs font-medium text-muted-foreground"
                      >
                        Contingency &amp; Site Supervision Reserve (4%)
                      </td>
                      <td className="py-2.5 font-bold tabular-nums text-right text-muted-foreground">
                        {formatINR(result.contingencyCost)}
                      </td>
                    </tr>
                  )}
                  {/* Grand Total */}
                  <tr key="grand-total-row" className="border-t-2 border-primary bg-primary/5">
                    <td colSpan={2} className="py-3 pr-4 font-bold text-foreground">
                      Total Construction Estimate ({result.floors} Floors)
                    </td>
                    <td colSpan={3} className="py-3 pr-4 text-xs font-semibold text-primary">
                      {formatArea(result.totalBuiltUpArea)} Total Chargeable Area
                    </td>
                    <td className="py-3 font-extrabold tabular-nums text-right text-base text-primary">
                      {formatINR(result.totalCost)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Section>
        )}

        {/* FEATURES & CIRCULATION BREAKDOWN */}
        {result.featureBreakdown && result.featureBreakdown.length > 0 && (
          <Section
            title="Features &amp; Circulation Specifications"
            subtitle="Engineered architectural features, staircases, vertical transport, and site utilities."
          >
            <div className="grid gap-3 sm:grid-cols-2">
              {result.featureBreakdown.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-border/80 bg-background p-4 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-bold text-foreground">{item.label}</h4>
                      <p className="mt-1 text-xs text-muted-foreground">{item.formula}</p>
                    </div>
                    <span className="rounded-lg bg-primary/10 px-2.5 py-1 text-sm font-bold text-primary tabular-nums">
                      {formatINR(item.totalCost)}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2 text-[11px] text-muted-foreground">
                    <span>
                      Qty: {item.quantity} {item.unit} @ {formatINR(item.unitRate)}/{item.unit}
                    </span>
                    <span className="font-medium text-foreground/80">{item.rateSource}</span>
                  </div>
                </div>
              ))}
            </div>
          </Section>
        )}

        <Section title="Project summary">
          <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
            {projectRows.map(([label, value]) => (
              <div
                key={label}
                className="flex items-baseline justify-between gap-4 border-b border-border/70 pb-2"
              >
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="text-sm font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section
          title="Material breakdown"
          subtitle={`${stats.includedCount} components included, ${stats.excludedCount} excluded. Cost = quantity × selected rate.`}
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[46rem] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-[0.12em] text-muted-foreground">
                  <th className="py-2 pr-4 font-semibold">Material</th>
                  <th className="py-2 pr-4 font-semibold">Quantity</th>
                  <th className="py-2 pr-4 font-semibold">Rate</th>
                  <th className="py-2 pr-4 font-semibold">Cost</th>
                  <th className="py-2 font-semibold">Share</th>
                </tr>
              </thead>
              <tbody>
                {result.components.map((c) => (
                  <tr key={c.materialId} className="border-b border-border/60 align-top">
                    <td className="py-3 pr-4">
                      <span className="font-medium">{c.label}</span>
                      <span className="block text-xs text-muted-foreground">
                        {c.category} · per {c.unit}
                      </span>
                    </td>
                    <td className="py-3 pr-4 tabular-nums">
                      {c.quantity === null ? "—" : formatNumber(c.quantity)}
                      <span className="block text-xs text-muted-foreground">
                        {c.quantitySourceLabel}
                      </span>
                    </td>
                    <td className="py-3 pr-4 tabular-nums">
                      {c.rate === null ? "—" : formatINR(c.rate)}
                      <span className="block text-xs text-muted-foreground">
                        {c.rateSourceLabel}
                      </span>
                    </td>
                    <td className="py-3 pr-4 font-semibold tabular-nums">
                      {c.included ? (
                        formatINR(c.cost ?? 0)
                      ) : (
                        <span className="text-xs font-medium text-destructive">
                          {c.exclusionReason}
                        </span>
                      )}
                    </td>
                    <td className="py-3 tabular-nums">
                      {c.included ? (
                        <span className="flex items-center gap-2">
                          <span className="h-1.5 w-16 overflow-hidden rounded-full bg-secondary">
                            <span
                              className="block h-full rounded-full bg-primary"
                              style={{ width: `${Math.min(c.sharePercent, 100)}%` }}
                            />
                          </span>
                          {formatNumber(c.sharePercent)}%
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {stats.byCategory.length > 0 && (
            <div className="mt-6">
              <h3 className="text-sm font-semibold">By category</h3>
              <div className="mt-3 space-y-2">
                {stats.byCategory.map((row) => (
                  <div key={row.category} className="text-sm">
                    <div className="flex items-baseline justify-between gap-4">
                      <span className="text-muted-foreground">{row.category}</span>
                      <span className="font-semibold tabular-nums">
                        {formatINR(row.cost)} · {formatNumber(row.percent)}%
                      </span>
                    </div>
                    <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-secondary">
                      <span
                        className="block h-full rounded-full bg-accent"
                        style={{ width: `${Math.min(row.percent, 100)}%` }}
                      />
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Section>

        <Section title="Estimated Material Quantities" subtitle={QUANTITIES_NOTE}>
          <MaterialQuantities
            builtUpArea={result.project.builtUpArea}
            quality={result.project.quality}
            plotArea={result.project.plotArea}
          />
        </Section>

        <Section
          title="Rate Sources & Transparency"
          subtitle="Strict priority protocol: User Custom Rate (Priority 1) > City Benchmark Rate > Nearest Market Reference > Rate Unavailable."
        >
          <div className="space-y-3.5">
            {result.components.map((c) => {
              const isCustom = c.rateSourceLabel === "My rate";
              const isNearest = c.rateSourceLabel === "Nearest Ref";
              const isLocal =
                c.rateSourceLabel === "Local Rate" || c.rateSourceLabel === "City Rate";

              return (
                <div
                  key={c.materialId}
                  className="rounded-xl border border-border/80 bg-muted/20 p-3"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground">{c.label}</span>
                      {isCustom ? (
                        <span className="rounded-full border border-purple-300 bg-purple-100 px-2 py-0.5 text-[10px] font-bold text-purple-800 dark:border-purple-800 dark:bg-purple-950 dark:text-purple-300">
                          USER CUSTOM RATE
                        </span>
                      ) : isLocal ? (
                        <span className="rounded-full border border-emerald-300 bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                          CITY BENCHMARK RATE
                        </span>
                      ) : isNearest ? (
                        <span className="rounded-full border border-amber-300 bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300">
                          NEAREST MARKET REFERENCE
                        </span>
                      ) : (
                        <span className="rounded-full border border-blue-300 bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-300">
                          MARKET REFERENCE
                        </span>
                      )}
                    </div>

                    <span className="font-bold tabular-nums text-foreground">
                      {c.rate === null ? "Rate unavailable" : `${formatINR(c.rate)} / ${c.unit}`}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">
                    {c.rateSourceDetail}
                  </p>
                </div>
              );
            })}
          </div>
        </Section>

        <Section title="Budget comparison">
          {project.targetBudget === null ? (
            <p className="text-sm text-muted-foreground">
              No target budget was entered, so no comparison was made.
            </p>
          ) : (
            <div className="space-y-3 text-sm">
              <Row label="Target budget" value={formatINR(project.targetBudget)} />
              <Row label="Estimated cost" value={formatINR(result.totalCost)} />
              <Row
                label="Difference (Target − Estimate)"
                value={formatINR(result.budgetDifference ?? 0)}
              />
              <p className={`pt-2 font-semibold ${statusTone}`}>
                Status: {result.budgetStatusLabel}
              </p>
            </div>
          )}
        </Section>

        {/* REPORTS & DOCUMENT EXPORT MODULE */}
        <ReportsModule result={result} />

        <Section title="Calculation method">
          <p className="text-sm text-muted-foreground">
            Detailed cost estimate. {DETAILED_METHOD_NOTE}
          </p>
          <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
            <li>Component Cost = Quantity × Selected rate</li>
            <li>Estimated Cost = sum of all included components</li>
            <li>Difference = Target Budget − Estimated Cost</li>
          </ul>
        </Section>

        <Section title="How was this calculated?">
          <button
            type="button"
            onClick={() => setShowAudit((v) => !v)}
            aria-expanded={showAudit}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary"
          >
            <ChevronDown
              className={`size-4 transition-transform ${showAudit ? "rotate-180" : ""}`}
            />
            {showAudit ? "Hide" : "Show"} the full audit and assumptions
          </button>
          {showAudit && (
            <div className="mt-5 space-y-6">
              <AuditTable rows={result.audit} />
              <div>
                <h3 className="text-sm font-semibold">Assumptions used</h3>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed text-muted-foreground">
                  {result.assumptions.map((a) => (
                    <li key={a}>• {a}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </Section>

        <Disclaimer
          title="AI-Assisted Preliminary Construction Estimate & Approximate Construction Timeline"
          text={`${MATERIALS_DISCLAIMER} This preliminary estimate and approximate construction timeline are generated for planning and architectural feasibility. Actual construction costs and schedules depend on structural engineering drawings, soil conditions, local municipal approvals, contractor contracts, and market commodity rates at the time of procurement.`}
        />

        <BackLink />
      </div>
    </SiteShell>
  );
}

/* ------------------------------- bits ------------------------------ */

function Section({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-border bg-card p-6">
      <h2 className="text-lg font-semibold">{title}</h2>
      {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function AuditTable({ rows }: { rows: { input: string; calculation: string; result: string }[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-border text-xs uppercase tracking-[0.14em] text-muted-foreground">
            <th className="py-2 pr-4 font-semibold">User input</th>
            <th className="py-2 pr-4 font-semibold">Calculation</th>
            <th className="py-2 font-semibold">Result</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((step, i) => (
            <tr key={i} className="border-b border-border/60 align-top">
              <td className="py-3 pr-4 text-muted-foreground">{step.input}</td>
              <td className="py-3 pr-4 text-muted-foreground">{step.calculation}</td>
              <td className="py-3 font-semibold tabular-nums">{step.result}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Disclaimer({ title, text }: { title?: string; text: string }) {
  return (
    <section className="rounded-xl border border-dashed border-border p-6">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        {title || "Disclaimer"}
      </p>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
    </section>
  );
}

function BackLink() {
  return (
    <Link
      to="/planner"
      className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-2 text-sm font-medium transition-colors hover:bg-secondary"
    >
      <ArrowLeft className="size-4" />
      Back to the calculator
    </Link>
  );
}

function SummaryCard({
  label,
  value,
  note,
  tone,
}: {
  label: string;
  value: string;
  note?: string | undefined;
  tone?: string | undefined;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
      <p className="mt-2 font-display text-xl font-bold tabular-nums">{value}</p>
      {note && <p className={`mt-1 text-xs font-medium ${tone ?? ""}`}>{note}</p>}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-border/70 pb-2">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-semibold tabular-nums">{value}</span>
    </div>
  );
}

function MaterialQuantities({
  builtUpArea,
  quality,
  plotArea,
}: {
  builtUpArea: number;
  quality: DetailedResult["project"]["quality"];
  plotArea: number | null;
}) {
  const { rows, profile } = estimateMaterialQuantities({
    builtUpArea,
    quality,
    plotArea,
  });

  if (rows.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Enter a built-up area to see estimated material quantities.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {rows.map((row) => (
          <div key={row.id} className="rounded-lg border border-border/70 bg-secondary/40 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              {row.label}
            </p>
            <p className="mt-1.5 font-display text-xl font-bold tabular-nums">
              {row.value}
              {row.unit && (
                <span className="ml-1.5 text-sm font-medium text-muted-foreground">{row.unit}</span>
              )}
            </p>
            {row.secondary && (
              <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">{row.secondary}</p>
            )}
            {row.breakdown && (
              <ul className="mt-2 space-y-0.5 text-xs text-muted-foreground">
                {row.breakdown.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}
            <p className="mt-2 text-[0.7rem] leading-relaxed text-muted-foreground">{row.basis}</p>
          </div>
        ))}
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Room configuration is inferred from your built-up area and plot for this estimate: about{" "}
        {profile.floors} floor(s), {profile.bedrooms} bedrooms and {profile.bathrooms} bathrooms.
        Quantities scale with the area, floors and quality you enter.
      </p>
    </div>
  );
}
