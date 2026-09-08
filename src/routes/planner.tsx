import { createFileRoute } from "@tanstack/react-router";
import { Info, RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import { SiteShell } from "@/components/site-shell";
import {
  ESTIMATE_DISCLAIMER,
  countProvidedInputs,
  createEmptyInputs,
  estimateFoundation,
  parseNumericField,
  totalInputCount,
} from "@/lib/estimation/foundation";
import type { FoundationInputs } from "@/lib/estimation/types";

export const Route = createFileRoute("/planner")({
  head: () => ({
    meta: [
      { title: "Foundation Planner | BUILDWISE AI" },
      {
        name: "description",
        content:
          "Enter foundation geometry, reinforcement and unit rates in the BUILDWISE AI planner. All fields start empty and every value is yours.",
      },
      { property: "og:title", content: "Foundation Planner | BUILDWISE AI" },
      {
        property: "og:description",
        content:
          "Modular foundation planning inputs with no defaults and no invented results.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PlannerPage,
});

type FieldKey = keyof FoundationInputs;

interface Field {
  key: FieldKey;
  label: string;
  unit: string;
  hint: string;
  step?: string;
}

const modules: { id: string; title: string; blurb: string; fields: Field[] }[] = [
  {
    id: "geometry",
    title: "Geometry",
    blurb: "The measured footprint of the foundation as set out on site.",
    fields: [
      { key: "lengthM", label: "Overall length", unit: "m", hint: "Plan length of the foundation footprint.", step: "0.01" },
      { key: "widthM", label: "Overall width", unit: "m", hint: "Plan width of the foundation footprint.", step: "0.01" },
      { key: "depthM", label: "Excavation depth", unit: "m", hint: "Depth from stripped level to founding level.", step: "0.01" },
      { key: "slabThicknessM", label: "Slab / raft thickness", unit: "m", hint: "Structural thickness of the slab or raft.", step: "0.01" },
      { key: "footingCount", label: "Isolated footings", unit: "no.", hint: "Count of separate pad footings, if any.", step: "1" },
    ],
  },
  {
    id: "reinforcement",
    title: "Reinforcement",
    blurb: "Steel content, expressed the way your engineer specifies it.",
    fields: [
      { key: "steelRatioKgPerM3", label: "Steel ratio", unit: "kg/m³", hint: "Kilograms of reinforcement per cubic metre of concrete.", step: "0.1" },
    ],
  },
  {
    id: "rates",
    title: "Unit rates",
    blurb: "Your local rates, in your own currency. Nothing is assumed.",
    fields: [
      { key: "concreteRatePerM3", label: "Concrete rate", unit: "per m³", hint: "Supplied and placed concrete rate.", step: "0.01" },
      { key: "steelRatePerKg", label: "Steel rate", unit: "per kg", hint: "Supplied, cut, bent and fixed reinforcement.", step: "0.01" },
      { key: "excavationRatePerM3", label: "Excavation rate", unit: "per m³", hint: "Bulk excavation and cart away.", step: "0.01" },
    ],
  },
];

function PlannerPage() {
  const [raw, setRaw] = useState<Record<string, string>>({});
  const [projectName, setProjectName] = useState("");

  const inputs = useMemo<FoundationInputs>(() => {
    const next = createEmptyInputs();
    (Object.keys(next) as FieldKey[]).forEach((key) => {
      next[key] = parseNumericField(raw[key] ?? "");
    });
    return next;
  }, [raw]);

  const result = useMemo(() => estimateFoundation(inputs), [inputs]);
  const provided = countProvidedInputs(inputs);
  const total = totalInputCount();

  return (
    <SiteShell>
      <div className="border-b border-border bg-navy text-navy-foreground">
        <div className="mx-auto w-full max-w-6xl px-5 py-12">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            Foundation planner
          </p>
          <h1 className="mt-3 text-3xl font-bold sm:text-4xl">
            Describe your foundation
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-navy-foreground/75 sm:text-base">
            Every field below starts empty on purpose. Fill in only what you
            know — partial information is fine at this stage.
          </p>
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-6xl gap-8 px-5 py-10 lg:grid-cols-[1fr_20rem] lg:items-start">
        <div className="space-y-6">
          <section className="rounded-xl border border-border bg-card p-6">
            <label
              htmlFor="project-name"
              className="text-sm font-semibold"
            >
              Project reference
            </label>
            <p className="mt-1 text-xs text-muted-foreground">
              Optional label so you can tell sessions apart.
            </p>
            <input
              id="project-name"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder=""
              className="mt-3 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/25"
            />
          </section>

          {modules.map((mod) => (
            <section
              key={mod.id}
              className="rounded-xl border border-border bg-card p-6"
            >
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="text-lg font-semibold">{mod.title}</h2>
                <span className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
                  Module
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{mod.blurb}</p>

              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                {mod.fields.map((field) => (
                  <div key={field.key}>
                    <div className="flex items-baseline justify-between gap-2">
                      <label
                        htmlFor={field.key}
                        className="text-sm font-medium"
                      >
                        {field.label}
                      </label>
                      <span className="text-xs text-muted-foreground">
                        {field.unit}
                      </span>
                    </div>
                    <input
                      id={field.key}
                      type="number"
                      inputMode="decimal"
                      step={field.step}
                      min="0"
                      value={raw[field.key] ?? ""}
                      onChange={(e) =>
                        setRaw((prev) => ({
                          ...prev,
                          [field.key]: e.target.value,
                        }))
                      }
                      placeholder=""
                      className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2 text-sm tabular-nums outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/25"
                    />
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                      {field.hint}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          ))}

          <button
            type="button"
            onClick={() => setRaw({})}
            className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-2 text-sm font-medium transition-colors hover:bg-secondary"
          >
            <RotateCcw className="size-4" />
            Clear all values
          </button>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="text-base font-semibold">Estimate status</h2>
            <p className="mt-1 text-xs uppercase tracking-[0.14em] text-accent">
              {result.status === "staged" ? "Engine staged" : result.status}
            </p>

            <div className="mt-4 rounded-lg bg-secondary p-4">
              <div className="flex items-center justify-between text-xs font-medium">
                <span>Values entered</span>
                <span className="tabular-nums">
                  {provided} / {total}
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-background">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${(provided / total) * 100}%` }}
                />
              </div>
            </div>

            <p className="mt-4 flex gap-2 text-sm leading-relaxed text-muted-foreground">
              <Info className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>{result.message}</span>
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
