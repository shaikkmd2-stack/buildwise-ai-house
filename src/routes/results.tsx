import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ChevronDown } from "lucide-react";
import { useState } from "react";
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
  type DetailedResult,
} from "@/lib/estimation/detailed";
import { MATERIALS_DISCLAIMER } from "@/lib/estimation/materials";
import {
  QUANTITIES_NOTE,
  estimateMaterialQuantities,
} from "@/lib/estimation/material-quantities";
import { useCalculationResult, useDetailedResult } from "@/lib/estimation/store";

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

function ResultsPage() {
  const result = useCalculationResult();
  const detailed = useDetailedResult();

  if (detailed) return <DetailedResults result={detailed} />;

  if (!result) {
    return (
      <SiteShell>
        <div className="mx-auto w-full max-w-3xl px-5 py-20 text-center">
          <h1 className="text-3xl font-bold">No estimate yet</h1>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Fill in the calculator and press Calculate Estimate. Your results
            will appear here, built entirely from the values you entered.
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

  const { inputs } = result;
  const statusTone =
    result.budgetStatus === "above"
      ? "text-destructive"
      : result.budgetStatus === "below" || result.budgetStatus === "within"
        ? "text-primary"
        : "text-muted-foreground";

  const inputRows: [string, string][] = [
    ["Plot length", `${formatNumber(inputs.plotLength)} ft`],
    ["Plot width", `${formatNumber(inputs.plotWidth)} ft`],
    ["Plot area", formatArea(result.plotArea)],
    [
      inputs.builtUpAreaWasEstimated ? "Estimated Built-up Area" : "Built-up area",
      formatArea(inputs.builtUpArea),
    ],
    ["Construction quality", inputs.qualityLabel],
    ["Your construction cost", `${formatINR(inputs.costPerSqft)} / sq.ft`],
    [
      "Target budget",
      inputs.targetBudget === null ? "Not entered" : formatINR(inputs.targetBudget),
    ],
  ];

  return (
    <SiteShell>
      <div className="border-b border-border bg-navy text-navy-foreground">
        <div className="mx-auto w-full max-w-6xl px-5 py-12">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            Preliminary estimate · Quick method
          </p>
          <h1 className="mt-3 text-3xl font-bold sm:text-4xl">
            {formatINR(result.totalEstimate)}
          </h1>
          <p className="mt-3 text-sm text-navy-foreground/75">
            {formatArea(inputs.builtUpArea)} at {formatINR(inputs.costPerSqft)} per
            sq.ft · {inputs.qualityLabel} quality
          </p>
        </div>
      </div>

      <div className="mx-auto w-full max-w-6xl space-y-6 px-5 py-10">
        <div className="grid gap-4 sm:grid-cols-3">
          <SummaryCard label="Estimated cost" value={formatINR(result.totalEstimate)} />
          <SummaryCard
            label="Cost per sq.ft applied"
            value={`${formatINR(result.costPerSqftApplied)} / sq.ft`}
          />
          <SummaryCard
            label="Budget difference"
            value={
              result.budgetDifference === null
                ? "—"
                : formatINR(result.budgetDifference)
            }
            note={result.budgetStatusLabel}
            tone={statusTone}
          />
        </div>

        <Section title="Project summary">
          <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
            {inputRows.map(([label, value]) => (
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

        <Section title="Calculation method">
          <p className="text-sm text-muted-foreground">
            Quick estimate. {QUICK_METHOD_NOTE}
          </p>
        </Section>

        <Section title="Budget comparison">
          {inputs.targetBudget === null ? (
            <p className="text-sm text-muted-foreground">
              No target budget was entered, so no comparison was made.
            </p>
          ) : (
            <div className="space-y-3 text-sm">
              <Row label="Target budget" value={formatINR(inputs.targetBudget)} />
              <Row label="Estimated cost" value={formatINR(result.totalEstimate)} />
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

        <Section
          title="How was this calculated?"
          subtitle="Every step from what you entered to what came out."
        >
          <AuditTable rows={result.audit} />
        </Section>

        <Disclaimer text={RESULTS_DISCLAIMER} />

        <BackLink />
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
    [
      "Plot length",
      project.plotLength === null ? "—" : `${formatNumber(project.plotLength)} ft`,
    ],
    [
      "Plot width",
      project.plotWidth === null ? "—" : `${formatNumber(project.plotWidth)} ft`,
    ],
    ["Plot area", project.plotArea === null ? "—" : formatArea(project.plotArea)],
    [
      project.builtUpAreaWasEstimated ? "Estimated Built-up Area" : "Built-up area",
      formatArea(project.builtUpArea),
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
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            Preliminary estimate · Detailed method
          </p>
          <h1 className="mt-3 text-3xl font-bold sm:text-4xl">
            {formatINR(result.totalCost)}
          </h1>
          <p className="mt-3 text-sm text-navy-foreground/75">
            {formatArea(project.builtUpArea)} · {project.qualityLabel} quality ·{" "}
            {project.locationLabel} · {stats.includedCount} components included
          </p>
        </div>
      </div>

      <div className="mx-auto w-full max-w-6xl space-y-6 px-5 py-10">
        {/* COST SUMMARY */}
        <div className="grid gap-4 sm:grid-cols-4">
          <SummaryCard label="Estimated cost" value={formatINR(result.totalCost)} />
          <SummaryCard
            label="Cost per sq.ft"
            value={
              result.costPerSqft === null
                ? "—"
                : `${formatINR(result.costPerSqft)} / sq.ft`
            }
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

        <Section
          title="Estimated Material Quantities"
          subtitle={QUANTITIES_NOTE}
        >
          <MaterialQuantities
            builtUpArea={result.project.builtUpArea}
            quality={result.project.quality}
            plotArea={result.project.plotArea}
          />
        </Section>

        <Section
          title="Rate sources"
          subtitle="Custom rates you entered always take priority over reference rates."
        >
          <div className="space-y-3">
            {result.components.map((c) => (
              <div key={c.materialId} className="border-b border-border/70 pb-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                  <span className="font-medium">{c.label}</span>
                  <span className="tabular-nums">
                    {c.rate === null
                      ? "Rate unavailable — please enter a rate."
                      : `${formatINR(c.rate)} / ${c.unit}`}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {c.rateSourceDetail}
                </p>
              </div>
            ))}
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

        <Disclaimer text={MATERIALS_DISCLAIMER} />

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
      {subtitle && (
        <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
      )}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function AuditTable({
  rows,
}: {
  rows: { input: string; calculation: string; result: string }[];
}) {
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

function Disclaimer({ text }: { text: string }) {
  return (
    <section className="rounded-xl border border-dashed border-border p-6">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        Disclaimer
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
      <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </p>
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
          <div
            key={row.id}
            className="rounded-lg border border-border/70 bg-secondary/40 p-4"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              {row.label}
            </p>
            <p className="mt-1.5 font-display text-xl font-bold tabular-nums">
              {row.value}
              {row.unit && (
                <span className="ml-1.5 text-sm font-medium text-muted-foreground">
                  {row.unit}
                </span>
              )}
            </p>
            {row.secondary && (
              <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                {row.secondary}
              </p>
            )}
            {row.breakdown && (
              <ul className="mt-2 space-y-0.5 text-xs text-muted-foreground">
                {row.breakdown.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}
            <p className="mt-2 text-[0.7rem] leading-relaxed text-muted-foreground">
              {row.basis}
            </p>
          </div>
        ))}
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Room configuration is inferred from your built-up area and plot for this
        estimate: about {profile.floors} floor(s), {profile.bedrooms} bedrooms and{" "}
        {profile.bathrooms} bathrooms. Quantities scale with the area, floors and
        quality you enter.
      </p>
    </div>
  );
}
