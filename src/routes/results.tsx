import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import {
  RESULTS_DISCLAIMER,
  formatArea,
  formatINR,
  formatNumber,
} from "@/lib/estimation/calculator";
import { useCalculationResult } from "@/lib/estimation/store";

export const Route = createFileRoute("/results")({
  head: () => ({
    meta: [
      { title: "Estimate Results | BUILDWISE AI" },
      {
        name: "description",
        content:
          "Your preliminary house construction estimate: inputs, rate applied, total cost, budget difference and a full calculation audit.",
      },
      { property: "og:title", content: "Estimate Results | BUILDWISE AI" },
      {
        property: "og:description",
        content:
          "Preliminary house construction estimate with a full input-to-result audit trail.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResultsPage,
});

function ResultsPage() {
  const result = useCalculationResult();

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
            Preliminary estimate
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

        <section className="rounded-xl border border-border bg-card p-6">
          <h2 className="text-lg font-semibold">Your inputs</h2>
          <dl className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2">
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
        </section>

        <section className="rounded-xl border border-border bg-card p-6">
          <h2 className="text-lg font-semibold">Budget comparison</h2>
          {inputs.targetBudget === null ? (
            <p className="mt-3 text-sm text-muted-foreground">
              No target budget was entered, so no comparison was made.
            </p>
          ) : (
            <div className="mt-4 space-y-3 text-sm">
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
        </section>

        <section className="rounded-xl border border-border bg-card p-6">
          <h2 className="text-lg font-semibold">Calculation audit</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Every step from what you entered to what came out.
          </p>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-[0.14em] text-muted-foreground">
                  <th className="py-2 pr-4 font-semibold">User input</th>
                  <th className="py-2 pr-4 font-semibold">Calculation</th>
                  <th className="py-2 font-semibold">Result</th>
                </tr>
              </thead>
              <tbody>
                {result.audit.map((step, i) => (
                  <tr key={i} className="border-b border-border/60 align-top">
                    <td className="py-3 pr-4 text-muted-foreground">{step.input}</td>
                    <td className="py-3 pr-4 text-muted-foreground">
                      {step.calculation}
                    </td>
                    <td className="py-3 font-semibold tabular-nums">
                      {step.result}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-xl border border-dashed border-border p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Disclaimer
          </p>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {RESULTS_DISCLAIMER}
          </p>
        </section>

        <Link
          to="/planner"
          className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-2 text-sm font-medium transition-colors hover:bg-secondary"
        >
          <ArrowLeft className="size-4" />
          Back to the calculator
        </Link>
      </div>
    </SiteShell>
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
  note?: string;
  tone?: string;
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
