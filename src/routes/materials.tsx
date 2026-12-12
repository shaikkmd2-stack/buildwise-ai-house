import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Search,
  Filter,
  Sparkles,
  RotateCcw,
  Building2,
  CheckCircle2,
  Layers,
  ArrowRight,
  ShieldCheck,
  Compass,
} from "lucide-react";
import { LocationSearch } from "@/components/location/location-search";
import { IndiaPricingMap } from "@/components/materials/india-pricing-map";
import { MaterialPriceCard } from "@/components/materials/material-price-card";
import { SiteShell } from "@/components/site-shell";
import { LocationInfo } from "@/lib/estimation/locations-data";
import { MATERIALS_DISCLAIMER, type MaterialId } from "@/lib/estimation/materials";
import {
  DETAILED_MATERIALS_CATALOG,
  MaterialCategoryKey,
  MaterialItemDefinition,
  resolveMaterialPrice,
} from "@/lib/estimation/pricing-service";
import {
  clearAllCustomRates,
  clearCustomRate,
  refreshMarketPrices,
  setCustomRate,
  setSelectedLocation,
  useCustomRates,
  useSelectedLocation,
} from "@/lib/estimation/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/materials")({
  head: () => ({
    meta: [
      { title: "India Material Price Explorer | BUILDWISE AI" },
      {
        name: "description",
        content:
          "All-India material pricing explorer for cement, steel, sand, aggregate, bricks, paint, labour and MEP services across Indian cities, towns, and districts.",
      },
      { property: "og:title", content: "India Material Price Explorer | BUILDWISE AI" },
      {
        property: "og:description",
        content:
          "Explore current construction material benchmarks, market references and customize supplier quotes across India.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MaterialsPage,
});

const CATEGORIES: { id: MaterialCategoryKey | "all"; label: string }[] = [
  { id: "all", label: "All Materials" },
  { id: "cement", label: "Cement" },
  { id: "steel", label: "Steel" },
  { id: "sand", label: "Sand" },
  { id: "aggregates", label: "Aggregates" },
  { id: "concrete", label: "Concrete" },
  { id: "bricks_blocks", label: "Bricks & Blocks" },
  { id: "flooring", label: "Flooring" },
  { id: "paint", label: "Paint" },
  { id: "wood", label: "Wood & Doors" },
  { id: "plumbing", label: "Plumbing" },
  { id: "electrical", label: "Electrical" },
  { id: "waterproofing", label: "Waterproofing" },
  { id: "labour", label: "Labour" },
];

function MaterialsPage() {
  const selectedLocation = useSelectedLocation();
  const customRates = useCustomRates();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<MaterialCategoryKey | "all">("all");
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Filter materials based on search and category
  const filteredMaterials = useMemo(() => {
    const query = (searchQuery ?? "").trim().toLowerCase();
    return DETAILED_MATERIALS_CATALOG.filter((item) => {
      const matchesCategory = selectedCategory === "all" || item.category === selectedCategory;
      const matchesQuery =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.specification.toLowerCase().includes(query) ||
        item.categoryLabel.toLowerCase().includes(query) ||
        item.brands.some((b) => b.toLowerCase().includes(query));
      return matchesCategory && matchesQuery;
    });
  }, [searchQuery, selectedCategory]);

  const customCount = Object.keys(customRates).length;

  function handleRefreshPrices() {
    setIsRefreshing(true);
    setTimeout(() => {
      refreshMarketPrices();
      setIsRefreshing(false);
    }, 500);
  }

  function handleSaveCustomRate(materialId: string, rate: number) {
    // Map detailed catalog id to store custom rate if legacy, or store directly
    setCustomRate(materialId as MaterialId, rate);
  }

  function handleClearCustomRate(materialId: string) {
    clearCustomRate(materialId as MaterialId);
  }

  return (
    <SiteShell>
      <div className="space-y-8 px-4 py-8 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        {/* Page Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-border/80 pb-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-bold uppercase tracking-wider text-primary">
              <Compass className="h-3.5 w-3.5" />
              BUILDWISE AI PRICING INTELLIGENCE
            </div>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              India Material Price Explorer
            </h1>
            <p className="mt-1 text-sm text-muted-foreground max-w-2xl">
              Search real-time wholesale yard benchmarks and market references across Indian cities,
              towns, and districts. Enter your supplier quotations with &ldquo;Use My Rate&rdquo;.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/planner"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground shadow-sm transition hover:bg-primary/90"
            >
              Open House Planner
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Top All-India Search Bar */}
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
              <Search className="h-3.5 w-3.5 text-primary" />
              1. Search Your Indian Location (City, Town, District or PIN Code)
            </label>
            <span className="text-xs text-muted-foreground">
              Supports any Indian municipality or pin
            </span>
          </div>

          <LocationSearch
            value={selectedLocation}
            onChange={(loc) => setSelectedLocation(loc)}
            showQuickChips={true}
          />
        </div>

        {/* Engineering Exhibition UI: India Pricing Map & Live Benchmarking Card */}
        <IndiaPricingMap
          location={selectedLocation}
          onRefreshPrices={handleRefreshPrices}
          isRefreshing={isRefreshing}
        />

        {/* Active Custom Rates Bar (If user customized any rates) */}
        {customCount > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-purple-300 bg-purple-50/80 p-4 dark:border-purple-800 dark:bg-purple-950/30">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-purple-600 text-white font-bold text-xs">
                {customCount}
              </span>
              <div>
                <h3 className="text-xs font-bold text-purple-950 dark:text-purple-200">
                  {customCount} Custom Supplier {customCount === 1 ? "Rate" : "Rates"} Active
                  (Priority 1)
                </h3>
                <p className="text-[11px] text-purple-800/80 dark:text-purple-300/80">
                  Your custom quotes override regional market reference benchmarks in the
                  calculation engine.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => clearAllCustomRates()}
                className="inline-flex items-center gap-1 rounded-lg border border-purple-300 bg-white px-3 py-1.5 text-xs font-semibold text-purple-900 shadow-2xs hover:bg-purple-50 dark:border-purple-700 dark:bg-purple-900 dark:text-purple-100"
              >
                <RotateCcw className="h-3 w-3" />
                Reset All to Market Rates
              </button>
            </div>
          </div>
        )}

        {/* Category Navigation Tabs & Search Filter */}
        <div className="space-y-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-primary" />
              <span className="text-sm font-bold text-foreground">Material Categories</span>
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                {filteredMaterials.length} items
              </span>
            </div>

            {/* Keyword Search within catalog */}
            <div className="relative w-full md:w-80">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by material, brand, grade..."
                className="w-full rounded-xl border border-input bg-background py-2 pl-9 pr-3 text-xs placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>

          {/* Category Chips Scrollbar */}
          <div className="flex overflow-x-auto pb-2 scrollbar-none gap-2">
            {CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={cn(
                    "shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition shadow-2xs",
                    isSelected
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "border border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
                  )}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Material Price Cards Grid */}
        {filteredMaterials.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-12 text-center">
            <Layers className="mx-auto h-8 w-8 text-muted-foreground/60" />
            <h3 className="mt-3 text-base font-bold text-foreground">
              No matching materials found
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Try adjusting your search query or select another category.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("all");
              }}
              className="mt-4 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
            >
              Show All Materials
            </button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredMaterials.map((mat) => {
              const priceData = resolveMaterialPrice(
                mat,
                selectedLocation,
                customRates[mat.id as MaterialId],
              );
              return (
                <MaterialPriceCard
                  key={mat.id}
                  item={mat}
                  priceData={priceData}
                  customRate={customRates[mat.id as MaterialId]}
                  onSaveCustomRate={handleSaveCustomRate}
                  onClearCustomRate={handleClearCustomRate}
                />
              );
            })}
          </div>
        )}

        {/* Regulatory & Engineering Disclaimer */}
        <div className="rounded-2xl border border-border/80 bg-muted/30 p-5 text-xs text-muted-foreground leading-relaxed">
          <div className="flex items-center gap-2 font-bold text-foreground mb-1.5">
            <ShieldCheck className="h-4 w-4 text-primary" />
            Pricing Honesty &amp; Estimation Caveats
          </div>
          {MATERIALS_DISCLAIMER}
        </div>
      </div>
    </SiteShell>
  );
}
