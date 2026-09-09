import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { MapPin, RotateCcw, Save, Search, Undo2 } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { formatINR } from "@/lib/estimation/calculator";
import {
  LOCATIONS,
  MATERIALS,
  MATERIALS_DISCLAIMER,
  RATE_UNAVAILABLE_MESSAGE,
  REFERENCE_AS_OF,
  REFERENCE_SOURCE_LABEL,
  getReferenceRate,
  resolveRate,
  type MaterialCategory,
  type MaterialId,
} from "@/lib/estimation/materials";
import { COEFFICIENT_BY_ID } from "@/lib/estimation/quantities";
import {
  clearAllCustomRates,
  clearCustomRate,
  setCustomRate,
  setLocationId,
  useCustomRates,
  useLocationId,
} from "@/lib/estimation/store";

export const Route = createFileRoute("/materials")({
  head: () => ({
    meta: [
      { title: "Materials & Rates | BUILDWISE AI" },
      {
        name: "description",
        content:
          "Compare indicative reference rates by location with your own custom rates for cement, steel, bricks, sand, labour and more. Your rates always take priority.",
      },
      { property: "og:title", content: "Materials & Rates | BUILDWISE AI" },
      {
        property: "og:description",
        content:
          "Reference rates and your own custom rates for every material used in a detailed cost estimate.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MaterialsPage,
});

type Mode = "reference" | "custom";

const CATEGORIES: MaterialCategory[] = [
  ...new Set(MATERIALS.map((m) => m.category)),
];

const inputClass =
  "w-full rounded-md border border-input bg-background px-3 py-2 text-sm tabular-nums outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/25";

function MaterialsPage() {
  const locationId = useLocationId();
  const customRates = useCustomRates();

  const [mode, setMode] = useState<Mode>("reference");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<MaterialCategory | "all">("all");
  const [drafts, setDrafts] = useState<Partial<Record<MaterialId, string>>>({});
  const [notice, setNotice] = useState<string | null>(null);

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    return MATERIALS.filter((m) => {
      const matchesCategory = category === "all" || m.category === category;
      const matchesQuery =
        query === "" ||
        m.label.toLowerCase().includes(query) ||
        m.category.toLowerCase().includes(query) ||
        m.unit.toLowerCase().includes(query);
      return matchesCategory && matchesQuery;
    });
  }, [search, category]);

  const customCount = Object.keys(customRates).length;

  function handleSave(materialId: MaterialId) {
    const raw = (drafts[materialId] ?? "").trim();
    if (raw === "") {
      setNotice("Enter a rate before saving it.");
      return;
    }
    const value = Number(raw);
    if (!Number.isFinite(value) || value <= 0) {
      setNotice("A custom rate must be a number greater than 0.");
      return;
    }
    setCustomRate(materialId, value);
    setNotice(null);
  }

  function handleResetOne(materialId: MaterialId) {
    clearCustomRate(materialId);
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[materialId];
      return next;
    });
    setNotice(null);
  }

  function handleUseReference(materialId: MaterialId) {
    const reference = getReferenceRate(materialId, locationId);
    if (!reference || reference.rate === null) {
      setNotice(
        `No reference rate exists for this material in ${LOCATIONS.find((l) => l.id === locationId)?.label}. ${RATE_UNAVAILABLE_MESSAGE}`,
      );
      return;
    }
    setDrafts((prev) => ({ ...prev, [materialId]: String(reference.rate) }));
    setNotice(null);
  }

  return (
    <SiteShell>
      <div className="border-b border-border bg-navy text-navy-foreground">
        <div className="mx-auto w-full max-w-6xl px-5 py-12">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            Materials &amp; rates
          </p>
          <h1 className="mt-3 text-3xl font-bold sm:text-4xl">
            Reference rates, and the rates you actually pay
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-navy-foreground/75 sm:text-base">
            Reference rates are an indicative dataset compiled inside the app —
            not live prices, not a supplier quotation. Anything you enter
            yourself takes priority over them everywhere in BUILDWISE AI.
          </p>
        </div>
      </div>

      <div className="mx-auto w-full max-w-6xl space-y-6 px-5 py-10">
        {/* Controls */}
        <section className="rounded-xl border border-border bg-card p-5">
          <div className="flex flex-wrap items-end gap-4">
            <div className="min-w-[15rem] flex-1">
              <label
                htmlFor="location"
                className="flex items-center gap-1.5 text-sm font-medium"
              >
                <MapPin className="size-3.5 text-primary" />
                Location
              </label>
              <select
                id="location"
                value={locationId}
                onChange={(e) => setLocationId(e.target.value)}
                className={`mt-2 ${inputClass}`}
              >
                {LOCATIONS.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-xs text-muted-foreground">
                Used by the calculator too. Changing it here changes which
                reference set the detailed estimate reads.
              </p>
            </div>

            <div className="min-w-[14rem] flex-1">
              <label htmlFor="search" className="text-sm font-medium">
                Search materials
              </label>
              <div className="relative mt-2">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="search"
                  type="search"
                  value={search}
                  placeholder="Cement, steel, labour…"
                  onChange={(e) => setSearch(e.target.value)}
                  className={`${inputClass} pl-9`}
                />
              </div>
            </div>

            <div className="min-w-[11rem]">
              <label htmlFor="category" className="text-sm font-medium">
                Category
              </label>
              <select
                id="category"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as MaterialCategory | "all")
                }
                className={`mt-2 ${inputClass}`}
              >
                <option value="all">All categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-border pt-5">
            <div
              role="tablist"
              aria-label="Rate mode"
              className="inline-flex rounded-md border border-border p-1"
            >
              <ModeTab
                active={mode === "reference"}
                onClick={() => setMode("reference")}
              >
                Market Reference
              </ModeTab>
              <ModeTab active={mode === "custom"} onClick={() => setMode("custom")}>
                My Custom Rates
              </ModeTab>
            </div>
            <p className="text-xs text-muted-foreground">
              Priority: your custom rate first, then the reference rate, then
              “{RATE_UNAVAILABLE_MESSAGE}”
            </p>
            {customCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  clearAllCustomRates();
                  setDrafts({});
                  setNotice("All custom rates cleared for this session.");
                }}
                className="ml-auto inline-flex items-center gap-2 rounded-md border border-border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-secondary"
              >
                <RotateCcw className="size-3.5" />
                Clear all custom rates ({customCount})
              </button>
            )}
          </div>

          {notice && (
            <p className="mt-3 text-sm text-muted-foreground">{notice}</p>
          )}
        </section>

        {/* Cards */}
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((material) => {
            const reference = getReferenceRate(material.id, locationId);
            const resolved = resolveRate(material.id, locationId, customRates);
            const saved = customRates[material.id];
            const draft = drafts[material.id] ?? "";
            const coefficient = COEFFICIENT_BY_ID[material.id];

            return (
              <article
                key={material.id}
                className="flex flex-col rounded-xl border border-border bg-card p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold">{material.label}</h2>
                    <p className="mt-0.5 text-xs uppercase tracking-[0.12em] text-muted-foreground">
                      {material.category} · per {material.unit}
                    </p>
                  </div>
                  <SourceBadge source={resolved.source} label={resolved.sourceLabel} />
                </div>

                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  {material.description}
                </p>

                {mode === "reference" ? (
                  <div className="mt-4 rounded-lg bg-secondary px-4 py-3">
                    {reference && reference.rate !== null ? (
                      <>
                        <p className="font-display text-xl font-bold tabular-nums">
                          {formatINR(reference.rate)}
                          <span className="ml-1 text-xs font-medium text-muted-foreground">
                            / {material.unit}
                          </span>
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {REFERENCE_SOURCE_LABEL} · {reference.locationLabel} ·
                          compiled {reference.asOf}
                        </p>
                        <p className="mt-1 text-xs font-medium text-accent-foreground/80">
                          Reference rate — verify locally.
                        </p>
                      </>
                    ) : (
                      <p className="text-sm font-medium text-destructive">
                        {RATE_UNAVAILABLE_MESSAGE}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="mt-4 space-y-3">
                    <div>
                      <label
                        htmlFor={`rate-${material.id}`}
                        className="text-xs font-medium"
                      >
                        My rate (₹ per {material.unit})
                      </label>
                      <input
                        id={`rate-${material.id}`}
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="any"
                        value={draft}
                        placeholder=""
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [material.id]: e.target.value,
                          }))
                        }
                        className={`mt-1.5 ${inputClass}`}
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleSave(material.id)}
                        className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                      >
                        <Save className="size-3.5" />
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUseReference(material.id)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-secondary"
                      >
                        <Undo2 className="size-3.5" />
                        Use reference
                      </button>
                      <button
                        type="button"
                        onClick={() => handleResetOne(material.id)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-secondary"
                      >
                        <RotateCcw className="size-3.5" />
                        Reset
                      </button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {saved !== undefined
                        ? `Saved for this session: ${formatINR(saved)} per ${material.unit}. This overrides the reference rate.`
                        : reference && reference.rate !== null
                          ? `No custom rate saved. The reference rate ${formatINR(reference.rate)} would be used.`
                          : RATE_UNAVAILABLE_MESSAGE}
                    </p>
                  </div>
                )}

                <div className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
                  <p>
                    <span className="font-medium text-foreground">In use: </span>
                    {resolved.rate === null
                      ? RATE_UNAVAILABLE_MESSAGE
                      : `${formatINR(resolved.rate)} per ${material.unit} — ${resolved.sourceLabel}`}
                  </p>
                  <p className="mt-1">
                    <span className="font-medium text-foreground">Quantity basis: </span>
                    {coefficient.perSqft === null
                      ? "Manual entry only."
                      : `${coefficient.perSqft} ${material.unit} per sq.ft of built-up area (indicative).`}
                  </p>
                </div>
              </article>
            );
          })}
        </section>

        {visible.length === 0 && (
          <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            No materials match that search.
          </p>
        )}

        <section className="rounded-xl border border-dashed border-border p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Disclaimer
          </p>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {MATERIALS_DISCLAIMER}
          </p>
          <p className="mt-3 text-xs text-muted-foreground">
            Reference dataset compiled {REFERENCE_AS_OF}. No live pricing service
            is used anywhere in this app.
          </p>
        </section>
      </div>
    </SiteShell>
  );
}

function ModeTab({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`rounded px-4 py-1.5 text-sm font-medium transition-colors ${
        active
          ? "bg-primary text-primary-foreground"
          : "text-muted-foreground hover:bg-secondary"
      }`}
    >
      {children}
    </button>
  );
}

function SourceBadge({
  source,
  label,
}: {
  source: "custom" | "reference" | "unavailable";
  label: string;
}) {
  const tone =
    source === "custom"
      ? "border-primary/40 bg-primary/10 text-primary"
      : source === "reference"
        ? "border-border bg-secondary text-muted-foreground"
        : "border-destructive/40 bg-destructive/10 text-destructive";
  return (
    <span
      className={`shrink-0 rounded-full border px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.1em] ${tone}`}
    >
      {label}
    </span>
  );
}
