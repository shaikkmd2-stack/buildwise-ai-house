import { useState } from "react";
import {
  Calendar,
  Clock,
  Layers,
  ChevronDown,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  MapPin,
  Database,
  Building2,
  CheckCircle2,
} from "lucide-react";
import { formatINR, formatArea } from "@/lib/estimation/calculator";
import type {
  CostDriver,
  StructuredCostCategory,
  StructuredEstimateResult,
} from "@/lib/estimation/construction-engine";
import type { ProjectTimeline, TimelineStage } from "@/lib/estimation/timeline";
import { getCityConstructionProfile } from "@/lib/estimation/india-rates-database";

interface StructuredBreakdownProps {
  structuredResult: StructuredEstimateResult;
  timeline: ProjectTimeline;
  floors: number;
  totalBuiltUpArea: number;
  locationLabel: string;
  qualityLabel: string;
}

export function StructuredBreakdown({
  structuredResult,
  timeline,
  floors,
  totalBuiltUpArea,
  locationLabel,
  qualityLabel,
}: StructuredBreakdownProps) {
  const [activeTab, setActiveTab] = useState<"categories" | "timeline" | "drivers" | "cityRates">(
    "categories",
  );
  const [expandedStages, setExpandedStages] = useState<Record<string, boolean>>({
    substructure: true,
    superstructure: true,
    finishes: true,
    mep: true,
    external: true,
    indirect: true,
  });

  const toggleStage = (stageKey: string) => {
    setExpandedStages((prev) => ({ ...prev, [stageKey]: !prev[stageKey] }));
  };

  const { categories, totalCost, costPerSqft, costDrivers, subtotals } = structuredResult;

  // Group 26 categories into logical engineering stages
  const stageGroups = [
    {
      key: "substructure",
      title: "Stage 1: Substructure & Earthworks",
      sub: "Excavation, anti-termite treatment, RCC footings & plinth beams",
      items: categories.filter((c) => c.group === "Substructure & Civil"),
      subtotal: subtotals.substructure,
      color: "border-amber-500/30 bg-amber-500/5 text-amber-900 dark:text-amber-200",
    },
    {
      key: "superstructure",
      title: "Stage 2: Superstructure & Civil Frame",
      sub: "Columns, beams, slabs, brickwork/block masonry, plastering & waterproofing",
      items: categories.filter((c) => c.group === "Superstructure & Shell"),
      subtotal: subtotals.superstructure,
      color: "border-blue-500/30 bg-blue-500/5 text-blue-900 dark:text-blue-200",
    },
    {
      key: "finishes",
      title: "Stage 3: Architectural Finishes & Joinery",
      sub: "Flooring, wall tiles, doors, windows, painting, false ceiling & woodwork",
      items: categories.filter((c) => c.group === "Architectural Finishes"),
      subtotal: subtotals.architecturalFinishes,
      color: "border-emerald-500/30 bg-emerald-500/5 text-emerald-900 dark:text-emerald-200",
    },
    {
      key: "mep",
      title: "Stage 4: Building Services (MEP & Utilities)",
      sub: "Concealed electrical conduits, plumbing, sanitary fixtures & water tanks",
      items: categories.filter((c) => c.group === "Services & Utilities"),
      subtotal: subtotals.servicesMEP,
      color: "border-purple-500/30 bg-purple-500/5 text-purple-900 dark:text-purple-200",
    },
    {
      key: "external",
      title: "Stage 5: External Development & Sustainability",
      sub: "Boundary wall, gate, rainwater harvesting, solar PV & landscaping",
      items: categories.filter((c) => c.group === "Site & External"),
      subtotal: subtotals.externalAndSustainability,
      color: "border-teal-500/30 bg-teal-500/5 text-teal-900 dark:text-teal-200",
    },
    {
      key: "indirect",
      title: "Stage 6: Site Overheads, Approvals & Contingency",
      sub: "Site mobilization, architectural drawings, supervision, tests & 4% contingency",
      items: categories.filter((c) => c.group === "Overhead & Professional"),
      subtotal: subtotals.indirectAndOverheads,
      color: "border-slate-500/30 bg-slate-500/5 text-slate-900 dark:text-slate-200",
    },
  ];

  return (
    <div className="space-y-6" id="specification-breakdown-container">
      {/* ========================================================================= */}
      {/* 1. EXECUTIVE SUMMARY CARD                                                 */}
      {/* ========================================================================= */}
      <div className="overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-br from-card via-secondary/20 to-primary/5 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 pb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
              <Sparkles className="size-3.5" />
              AI-Assisted Preliminary Construction Estimate
            </span>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground">
              Specification-Aware Construction Analysis
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold text-muted-foreground shadow-2xs">
              {locationLabel}
            </span>
            <span className="rounded-lg border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary shadow-2xs">
              {qualityLabel} Quality
            </span>
          </div>
        </div>

        {/* 4 Metric Highlights */}
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-xl border border-border/80 bg-background/90 p-4 shadow-2xs">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Total Estimated Cost
            </span>
            <p className="mt-1 text-2xl font-extrabold text-foreground tabular-nums">
              {formatINR(totalCost)}
            </p>
            <span className="mt-0.5 block text-[11px] text-muted-foreground">
              26 categories included
            </span>
          </div>

          <div className="rounded-xl border border-border/80 bg-background/90 p-4 shadow-2xs">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Unit Construction Rate
            </span>
            <p className="mt-1 text-2xl font-extrabold text-primary tabular-nums">
              {formatINR(costPerSqft)}
              <span className="text-xs font-medium text-muted-foreground"> / sq.ft</span>
            </p>
            <span className="mt-0.5 block text-[11px] text-muted-foreground">
              Chargeable built-up area
            </span>
          </div>

          <div className="rounded-xl border border-border/80 bg-background/90 p-4 shadow-2xs">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Construction Timeline
            </span>
            <p className="mt-1 text-2xl font-extrabold text-foreground tabular-nums">
              {timeline.totalMonths}
              <span className="text-xs font-medium text-muted-foreground"> Months</span>
            </p>
            <span className="mt-0.5 block text-[11px] text-muted-foreground">
              ~{timeline.totalWeeks} weeks ({timeline.totalWorkingDays} working days)
            </span>
          </div>

          <div className="rounded-xl border border-border/80 bg-background/90 p-4 shadow-2xs">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Project Scale
            </span>
            <p className="mt-1 text-2xl font-extrabold text-foreground tabular-nums">
              {formatArea(totalBuiltUpArea)}
            </p>
            <span className="mt-0.5 block text-[11px] text-muted-foreground">
              {floors} Floor{floors > 1 ? "s" : ""} Structure
            </span>
          </div>
        </div>

        {/* Engineering Notice */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-xs">
          <div className="flex items-center gap-2 text-foreground">
            <ShieldCheck className="size-4 text-primary shrink-0" />
            <span>
              Every user selection—from foundation system to sanitary fixtures, paint tier, and
              solar power—dynamically calculates itemized costs and project scheduling.
            </span>
          </div>
          <span className="font-semibold text-primary">Zero arbitrary multipliers</span>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. NAVIGATION TABS                                                        */}
      {/* ========================================================================= */}
      <div className="flex items-center gap-2 border-b border-border pb-1">
        <button
          type="button"
          onClick={() => setActiveTab("categories")}
          className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold transition-colors ${
            activeTab === "categories"
              ? "bg-primary text-primary-foreground shadow-2xs"
              : "text-muted-foreground hover:bg-secondary hover:text-foreground"
          }`}
        >
          <Layers className="size-4" />
          26-Category Specification Breakdown
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("timeline")}
          className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold transition-colors ${
            activeTab === "timeline"
              ? "bg-primary text-primary-foreground shadow-2xs"
              : "text-muted-foreground hover:bg-secondary hover:text-foreground"
          }`}
        >
          <Calendar className="size-4" />
          Approximate Construction Timeline ({timeline.totalMonths} Mos)
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("drivers")}
          className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold transition-colors ${
            activeTab === "drivers"
              ? "bg-primary text-primary-foreground shadow-2xs"
              : "text-muted-foreground hover:bg-secondary hover:text-foreground"
          }`}
        >
          <TrendingUp className="size-4" />
          Why Your Estimate Changed ({costDrivers.length} Drivers)
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("cityRates")}
          className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold transition-colors ${
            activeTab === "cityRates"
              ? "bg-primary text-primary-foreground shadow-2xs"
              : "text-muted-foreground hover:bg-secondary hover:text-foreground"
          }`}
        >
          <Database className="size-4" />
          India City Rate Database
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: 26 CATEGORIES BREAKDOWN                                            */}
      {/* ========================================================================= */}
      {activeTab === "categories" && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              Complete itemized bill of quantities across all 26 civil, architectural, and MEP work
              packages.
            </p>
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() =>
                  setExpandedStages({
                    substructure: true,
                    superstructure: true,
                    finishes: true,
                    mep: true,
                    external: true,
                    indirect: true,
                  })
                }
                className="text-primary hover:underline font-semibold"
              >
                Expand all
              </button>
              <span className="text-muted-foreground">·</span>
              <button
                type="button"
                onClick={() =>
                  setExpandedStages({
                    substructure: false,
                    superstructure: false,
                    finishes: false,
                    mep: false,
                    external: false,
                    indirect: false,
                  })
                }
                className="text-muted-foreground hover:underline"
              >
                Collapse all
              </button>
            </div>
          </div>

          {stageGroups.map((stage) => {
            const isExpanded = expandedStages[stage.key] ?? true;
            const stagePercent = totalCost > 0 ? Math.round((stage.subtotal / totalCost) * 100) : 0;

            return (
              <div
                key={stage.key}
                className="rounded-xl border border-border bg-card shadow-2xs overflow-hidden"
              >
                {/* Stage Header Accordion */}
                <button
                  type="button"
                  onClick={() => toggleStage(stage.key)}
                  className="flex w-full items-center justify-between p-4 text-left transition hover:bg-secondary/40"
                >
                  <div className="flex items-center gap-3">
                    <ChevronDown
                      className={`size-4 text-muted-foreground transition-transform ${
                        isExpanded ? "rotate-180" : ""
                      }`}
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-foreground">{stage.title}</h3>
                        <span className="rounded-md bg-secondary px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
                          {stage.items.length} work packages
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{stage.sub}</p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-sm font-extrabold text-foreground tabular-nums">
                      {formatINR(stage.subtotal)}
                    </span>
                    <span className="block text-[11px] font-semibold text-primary tabular-nums">
                      {stagePercent}% of project
                    </span>
                  </div>
                </button>

                {/* Table of Categories */}
                {isExpanded && (
                  <div className="border-t border-border/70 overflow-x-auto">
                    <table className="w-full min-w-[42rem] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-border/60 bg-muted/30 text-[11px] uppercase tracking-wider text-muted-foreground">
                          <th className="py-2.5 pl-4 pr-2 font-bold w-12 text-center">#</th>
                          <th className="py-2.5 px-3 font-bold">Category &amp; Work Package</th>
                          <th className="py-2.5 px-3 font-bold">Specification Basis</th>
                          <th className="py-2.5 px-3 font-bold text-right">Cost (₹)</th>
                          <th className="py-2.5 pl-3 pr-4 font-bold text-right w-20">Share</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/40">
                        {stage.items.map((cat: StructuredCostCategory) => (
                          <tr key={cat.id} className="hover:bg-muted/10 transition-colors">
                            <td className="py-2.5 pl-4 pr-2 text-center font-bold text-muted-foreground tabular-nums">
                              {cat.id}
                            </td>
                            <td className="py-2.5 px-3">
                              <span className="font-bold text-foreground">{cat.name}</span>
                            </td>
                            <td className="py-2.5 px-3 text-muted-foreground leading-relaxed">
                              {cat.specSummary}
                            </td>
                            <td className="py-2.5 px-3 text-right font-bold text-foreground tabular-nums">
                              {formatINR(cat.cost)}
                            </td>
                            <td className="py-2.5 pl-3 pr-4 text-right tabular-nums text-muted-foreground font-semibold">
                              {cat.percent}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: CONSTRUCTION TIMELINE                                              */}
      {/* ========================================================================= */}
      {activeTab === "timeline" && (
        <div className="space-y-6">
          {/* Timeline Header Banner */}
          <div className="rounded-xl border border-primary/25 bg-primary/5 p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                  Approximate Construction Timeline
                </span>
                <h3 className="mt-1 text-lg font-bold text-foreground">
                  Estimated Duration: {timeline.totalMonths} Months (~{timeline.totalWeeks} Weeks)
                </h3>
                <p className="mt-1 text-xs text-muted-foreground max-w-2xl leading-relaxed">
                  Calculated based on a {floors}-floor reinforced concrete framed residential
                  structure with critical path scheduling for curing cycles, multi-floor sequence,
                  and finish trades.
                </p>
              </div>
              <div className="flex gap-3">
                <div className="rounded-lg border border-border bg-background px-3.5 py-2 text-center shadow-2xs">
                  <span className="text-[10px] font-bold uppercase text-muted-foreground">
                    Total Days
                  </span>
                  <p className="text-base font-extrabold text-foreground tabular-nums">
                    {timeline.totalWorkingDays}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-background px-3.5 py-2 text-center shadow-2xs">
                  <span className="text-[10px] font-bold uppercase text-muted-foreground">
                    Total Weeks
                  </span>
                  <p className="text-base font-extrabold text-primary tabular-nums">
                    {timeline.totalWeeks}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Critical Path Explanation */}
          <div className="rounded-xl border border-border bg-card p-5 shadow-2xs space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
              <Clock className="size-3.5 text-primary" />
              Scheduling Principles &amp; Weather Curing Buffers
            </h4>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {timeline.criticalPathNotes}
            </p>
            <div className="grid gap-2 sm:grid-cols-3 pt-2">
              <div className="rounded-lg border border-border/70 bg-secondary/30 p-2.5 text-xs">
                <span className="font-bold text-foreground block">IS 456 Curing Buffer</span>
                <span className="text-muted-foreground text-[11px]">
                  14–21 days wet hessian curing mandated for RCC slab and column strength.
                </span>
              </div>
              <div className="rounded-lg border border-border/70 bg-secondary/30 p-2.5 text-xs">
                <span className="font-bold text-foreground block">Multi-Floor Staging</span>
                <span className="text-muted-foreground text-[11px]">
                  Ground floor masonry &amp; conduit rough-ins proceed concurrently with upper floor
                  slab shuttering.
                </span>
              </div>
              <div className="rounded-lg border border-border/70 bg-secondary/30 p-2.5 text-xs">
                <span className="font-bold text-foreground block">Wet to Dry Sequence</span>
                <span className="text-muted-foreground text-[11px]">
                  Waterproofing and internal plastering must complete before false ceiling and
                  woodwork begin.
                </span>
              </div>
            </div>
          </div>

          {/* Stage-by-Stage Gantt / List */}
          <div className="rounded-xl border border-border bg-card shadow-2xs overflow-hidden">
            <div className="border-b border-border/70 bg-muted/20 px-5 py-3.5 flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                Sequential Construction Schedule
              </h4>
              <span className="text-xs text-muted-foreground">
                {timeline.stages.length} Milestones
              </span>
            </div>

            <div className="divide-y divide-border/60">
              {timeline.stages.map((stage: TimelineStage, idx: number) => {
                const startPercent = Math.round(
                  ((stage.startWeek - 1) / Math.max(1, timeline.totalWeeks)) * 100,
                );
                const widthPercent = Math.max(
                  6,
                  Math.round((stage.durationWeeks / Math.max(1, timeline.totalWeeks)) * 100),
                );

                return (
                  <div
                    key={stage.id}
                    className="p-4 hover:bg-muted/10 transition-colors space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="flex size-6 items-center justify-center rounded-full bg-secondary text-xs font-bold text-foreground">
                          {idx + 1}
                        </span>
                        <div>
                          <span className="text-xs font-bold text-foreground">
                            {stage.stageName}
                          </span>
                          <span className="ml-2 text-[11px] text-muted-foreground">
                            {stage.description}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 text-xs">
                        {stage.parallelWith ? (
                          <span className="rounded bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                            Fast-track parallel
                          </span>
                        ) : (
                          <span className="rounded bg-secondary px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                            Critical path
                          </span>
                        )}
                        <span className="font-bold tabular-nums text-foreground">
                          Week {stage.startWeek} – {stage.endWeek}
                        </span>
                        <span className="rounded bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary tabular-nums">
                          {stage.durationWeeks} Wks
                        </span>
                      </div>
                    </div>

                    {/* Visual Progress Bar */}
                    <div className="relative h-2 w-full rounded-full bg-secondary overflow-hidden">
                      <div
                        className="absolute h-full rounded-full bg-primary transition-all"
                        style={{
                          left: `${startPercent}%`,
                          width: `${widthPercent}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: WHY YOUR ESTIMATE CHANGED (COST DRIVERS)                            */}
      {/* ========================================================================= */}
      {activeTab === "drivers" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
            <h3 className="text-sm font-bold text-foreground">
              Cost Drivers &amp; Specification Impact Analysis
            </h3>
            <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
              Every design and material choice you made directly adjusted the baseline construction
              budget. Below is the precise engineering rationale and rupee impact of each selected
              specification.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {costDrivers.map((driver: CostDriver, index: number) => (
              <div
                key={index}
                className="rounded-xl border border-border/80 bg-card p-4 shadow-2xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-bold text-foreground">{driver.name}</span>
                    <span
                      className={`rounded px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                        driver.impactAmount > 0
                          ? "bg-primary/10 text-primary"
                          : driver.impactAmount < 0
                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                            : "bg-secondary text-muted-foreground"
                      }`}
                    >
                      {driver.impactAmount > 0 ? "+" : ""}
                      {formatINR(driver.impactAmount)}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground border-t border-border/60 pt-2">
                    <span>
                      Classification:{" "}
                      <strong className="text-foreground font-semibold">{driver.category}</strong>
                    </span>
                    <span className="font-semibold text-primary">{driver.impactPercent}%</span>
                  </div>

                  <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                    {driver.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: INDIA CITY RATE DATABASE BENCHMARKS                                 */}
      {/* ========================================================================= */}
      {activeTab === "cityRates" &&
        (() => {
          const profile = getCityConstructionProfile(locationLabel);
          const r = profile.rates;

          return (
            <div className="space-y-5">
              {/* Header & Disclosures Banner */}
              <div className="rounded-xl border border-primary/20 bg-primary/5 p-4.5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold">
                      <MapPin className="size-4" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-foreground">
                        {profile.cityName}, {profile.state} — Construction Rate Profile
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        Region:{" "}
                        <span className="font-semibold text-foreground">
                          {profile.region.toUpperCase()}
                        </span>{" "}
                        · Zone Tier:{" "}
                        <span className="font-semibold text-foreground">
                          {profile.tier.toUpperCase()}
                        </span>{" "}
                        · Cost Factor:{" "}
                        <span className="font-semibold text-primary">{profile.factor}x</span>
                      </p>
                    </div>
                  </div>

                  <div className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs text-muted-foreground shadow-2xs">
                    {profile.isFallback ? (
                      <span className="text-amber-700 dark:text-amber-400 font-semibold">
                        Nearest Available Market Reference Used
                      </span>
                    ) : (
                      <span className="text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1">
                        <CheckCircle2 className="size-3.5" /> Calibrated City Profile
                      </span>
                    )}
                  </div>
                </div>

                {/* Mandatory Transparency Box */}
                <div className="mt-4 rounded-lg border border-border/80 bg-background/90 p-3 text-xs leading-relaxed text-muted-foreground">
                  <p className="font-semibold text-foreground">
                    Rate database: Indicative India city-wise construction market references
                  </p>
                  <p className="mt-1">
                    Rates are estimates for preliminary planning and are not supplier quotations.
                    Indicative city-wise market rates are compiled from regional wholesale
                    construction benchmarks. Prices are approximate and should be verified with
                    local suppliers before construction.
                  </p>
                </div>
              </div>

              {/* City Baseline Rates Grid */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {/* Materials Card */}
                <div className="rounded-xl border border-border/80 bg-card p-4 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between border-b border-border/60 pb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                      Core Raw Materials
                    </span>
                    <span className="text-[11px] text-muted-foreground">Wholesale Yards</span>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between py-1 border-b border-border/40">
                      <span className="text-muted-foreground">Cement OPC 53 Grade</span>
                      <span className="font-bold tabular-nums text-foreground">
                        {formatINR(r.materials.cementOpc53)} / bag
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-border/40">
                      <span className="text-muted-foreground">Cement PPC Grade</span>
                      <span className="font-bold tabular-nums text-foreground">
                        {formatINR(r.materials.cementPpc)} / bag
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-border/40">
                      <span className="text-muted-foreground">TMT Steel Fe500</span>
                      <span className="font-bold tabular-nums text-foreground">
                        {formatINR(r.materials.steelFe500)} / kg
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-border/40">
                      <span className="text-muted-foreground">TMT Steel Fe550D</span>
                      <span className="font-bold tabular-nums text-foreground">
                        {formatINR(r.materials.steelFe550)} / kg
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-border/40">
                      <span className="text-muted-foreground">Manufactured Sand (M-Sand)</span>
                      <span className="font-bold tabular-nums text-foreground">
                        {formatINR(r.materials.sandMsand)} / ton
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-border/40">
                      <span className="text-muted-foreground">River Sand</span>
                      <span className="font-bold tabular-nums text-foreground">
                        {formatINR(r.materials.riverSand)} / ton
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-border/40">
                      <span className="text-muted-foreground">Blue Metal Aggregates (20mm)</span>
                      <span className="font-bold tabular-nums text-foreground">
                        {formatINR(r.materials.aggregates20mm)} / ton
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-border/40">
                      <span className="text-muted-foreground">Red Clay Kiln Bricks</span>
                      <span className="font-bold tabular-nums text-foreground">
                        {formatINR(r.materials.redBricks)} / piece
                      </span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-muted-foreground">Autoclaved AAC Blocks</span>
                      <span className="font-bold tabular-nums text-foreground">
                        {formatINR(r.materials.aacBlocks)} / piece
                      </span>
                    </div>
                  </div>
                </div>

                {/* Architectural Finishes Card */}
                <div className="rounded-xl border border-border/80 bg-card p-4 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between border-b border-border/60 pb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                      Architectural Finishes
                    </span>
                    <span className="text-[11px] text-muted-foreground">Installed Rates</span>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between py-1 border-b border-border/40">
                      <span className="text-muted-foreground">
                        Vitrified Flooring Tiles (Double Charge)
                      </span>
                      <span className="font-bold tabular-nums text-foreground">
                        {formatINR(r.finishes.vitrifiedTilesPerSqft)} / sq.ft
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-border/40">
                      <span className="text-muted-foreground">Indian Granite Slabs</span>
                      <span className="font-bold tabular-nums text-foreground">
                        {formatINR(r.finishes.granitePerSqft)} / sq.ft
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-border/40">
                      <span className="text-muted-foreground">Italian / Banswara Marble</span>
                      <span className="font-bold tabular-nums text-foreground">
                        {formatINR(r.finishes.marblePerSqft)} / sq.ft
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-border/40">
                      <span className="text-muted-foreground">Hardwood / Engineered Wood</span>
                      <span className="font-bold tabular-nums text-foreground">
                        {formatINR(r.finishes.woodenFlooringPerSqft)} / sq.ft
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-border/40">
                      <span className="text-muted-foreground">
                        Wall Glazed Tiles (Bath/Kitchen)
                      </span>
                      <span className="font-bold tabular-nums text-foreground">
                        {formatINR(r.finishes.wallTilesPerSqft)} / sq.ft
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-border/40">
                      <span className="text-muted-foreground">
                        Internal Putty + Acrylic Emulsion
                      </span>
                      <span className="font-bold tabular-nums text-foreground">
                        {formatINR(r.finishes.paintingPerSqft)} / sq.ft
                      </span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-muted-foreground">Gypsum False Ceiling</span>
                      <span className="font-bold tabular-nums text-foreground">
                        {formatINR(r.finishes.falseCeilingGypsumPerSqft)} / sq.ft
                      </span>
                    </div>
                  </div>
                </div>

                {/* Labour Daily Wages Card */}
                <div className="rounded-xl border border-border/80 bg-card p-4 shadow-2xs space-y-3 sm:col-span-2 lg:col-span-1">
                  <div className="flex items-center justify-between border-b border-border/60 pb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                      City Labour Wages
                    </span>
                    <span className="text-[11px] text-muted-foreground">Per Day (8-Hr Shift)</span>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between py-1 border-b border-border/40">
                      <span className="text-muted-foreground">Head Mason (Raj Mistry)</span>
                      <span className="font-bold tabular-nums text-foreground">
                        {formatINR(r.labour.masonPerDay)} / day
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-border/40">
                      <span className="text-muted-foreground">Bar Bender (Steel Fitter)</span>
                      <span className="font-bold tabular-nums text-foreground">
                        {formatINR(r.labour.barBenderPerDay)} / day
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-border/40">
                      <span className="text-muted-foreground">
                        Skilled Carpenter (Shuttering/Wood)
                      </span>
                      <span className="font-bold tabular-nums text-foreground">
                        {formatINR(r.labour.carpenterPerDay)} / day
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-border/40">
                      <span className="text-muted-foreground">Licensed Electrician</span>
                      <span className="font-bold tabular-nums text-foreground">
                        {formatINR(r.labour.electricianPerDay)} / day
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-border/40">
                      <span className="text-muted-foreground">Master Plumber</span>
                      <span className="font-bold tabular-nums text-foreground">
                        {formatINR(r.labour.plumberPerDay)} / day
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-border/40">
                      <span className="text-muted-foreground">Professional Painter</span>
                      <span className="font-bold tabular-nums text-foreground">
                        {formatINR(r.labour.painterPerDay)} / day
                      </span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-muted-foreground">Helper / Mazdoor (Beldar)</span>
                      <span className="font-bold tabular-nums text-foreground">
                        {formatINR(r.labour.helperPerDay)} / day
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Specialty & Site Works */}
              <div className="rounded-xl border border-border/80 bg-card p-4 shadow-2xs space-y-3">
                <div className="flex items-center justify-between border-b border-border/60 pb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                    Specialty Sub-Structure & Site Works
                  </span>
                  <span className="text-[11px] text-muted-foreground">Engineered Site Works</span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4 text-xs">
                  <div className="rounded-lg bg-secondary/40 p-2.5">
                    <span className="text-muted-foreground block text-[11px]">
                      Machine Earth Excavation
                    </span>
                    <span className="font-bold text-foreground text-sm tabular-nums mt-0.5 block">
                      {formatINR(r.specialty.excavationPerCubicMeter)} / m³
                    </span>
                  </div>
                  <div className="rounded-lg bg-secondary/40 p-2.5">
                    <span className="text-muted-foreground block text-[11px]">
                      Anti-Termite Soil Treatment
                    </span>
                    <span className="font-bold text-foreground text-sm tabular-nums mt-0.5 block">
                      {formatINR(r.specialty.antiTermitePerSqft)} / sq.ft
                    </span>
                  </div>
                  <div className="rounded-lg bg-secondary/40 p-2.5">
                    <span className="text-muted-foreground block text-[11px]">
                      Elastomeric Waterproofing
                    </span>
                    <span className="font-bold text-foreground text-sm tabular-nums mt-0.5 block">
                      {formatINR(r.specialty.waterproofingPerSqft)} / sq.ft
                    </span>
                  </div>
                  <div className="rounded-lg bg-secondary/40 p-2.5">
                    <span className="text-muted-foreground block text-[11px]">
                      MS Scaffolding & Shuttering
                    </span>
                    <span className="font-bold text-foreground text-sm tabular-nums mt-0.5 block">
                      {formatINR(r.specialty.scaffoldingPerSqft)} / sq.ft
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
    </div>
  );
}
