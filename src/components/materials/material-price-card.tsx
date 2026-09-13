import { useState } from "react";
import {
  Sparkles,
  MapPin,
  TrendingDown,
  TrendingUp,
  Clock,
  Building,
  CheckCircle2,
  AlertTriangle,
  Pencil,
  RotateCcw,
  Check,
} from "lucide-react";
import { formatINR } from "@/lib/estimation/calculator";
import { MaterialItemDefinition, ResolvedMaterialPrice } from "@/lib/estimation/pricing-service";
import { cn } from "@/lib/utils";

interface MaterialPriceCardProps {
  item: MaterialItemDefinition;
  priceData: ResolvedMaterialPrice;
  customRate?: number;
  onSaveCustomRate: (materialId: string, rate: number) => void;
  onClearCustomRate: (materialId: string) => void;
}

export function MaterialPriceCard({
  item,
  priceData,
  customRate,
  onSaveCustomRate,
  onClearCustomRate,
}: MaterialPriceCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftRate, setDraftRate] = useState(customRate ? String(customRate) : "");
  const [selectedBrand, setSelectedBrand] = useState(priceData.brand);

  const isCustom = typeof customRate === "number" && customRate > 0;

  function handleSave() {
    const val = parseFloat(draftRate);
    if (!Number.isNaN(val) && val > 0) {
      onSaveCustomRate(item.id, val);
      setIsEditing(false);
    }
  }

  function handleReset() {
    onClearCustomRate(item.id);
    setDraftRate("");
    setIsEditing(false);
  }

  // Determine badge styling and label
  const getBadge = () => {
    if (isCustom) {
      return {
        label: "USER CUSTOM RATE",
        color:
          "bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800",
        icon: <CheckCircle2 className="h-3 w-3" />,
      };
    }
    if (
      priceData.rateType === "Local Market Reference Rate" ||
      priceData.rateType === "LIVE LOCAL RATE" ||
      priceData.rateType === "CURRENT MARKET RATE"
    ) {
      return {
        label:
          priceData.rateType === "LIVE LOCAL RATE"
            ? "Local Market Reference Rate"
            : priceData.rateType,
        color:
          "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
        icon: <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />,
      };
    }
    if (priceData.rateType === "NEAREST MARKET REFERENCE") {
      return {
        label: "NEAREST MARKET REFERENCE",
        color:
          "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
        icon: <AlertTriangle className="h-3 w-3" />,
      };
    }
    return {
      label: "MARKET REFERENCE",
      color:
        "bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800",
      icon: <Building className="h-3 w-3" />,
    };
  };

  const badge = getBadge();

  return (
    <div
      className={cn(
        "group relative flex flex-col justify-between rounded-2xl border bg-card p-5 shadow-sm transition-all duration-200 hover:shadow-md",
        isCustom
          ? "border-purple-300 dark:border-purple-800 bg-purple-50/20 dark:bg-purple-950/10"
          : "border-border hover:border-primary/40",
      )}
    >
      <div>
        {/* Top Badges */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-md bg-secondary/80 px-2 py-0.5 text-[11px] font-semibold text-secondary-foreground">
            {item.categoryLabel}
          </span>

          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-wider",
              badge.color,
            )}
          >
            {badge.icon}
            {badge.label}
          </span>
        </div>

        {/* Material Name & Grade */}
        <div className="mt-3">
          <h3 className="text-base font-bold text-foreground group-hover:text-primary transition-colors">
            {item.name}
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">{item.specification}</p>
        </div>

        {/* Brand Selector Pill */}
        {item.brands && item.brands.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-medium text-muted-foreground">Brands:</span>
            {item.brands.slice(0, 3).map((brandName) => (
              <span
                key={brandName}
                onClick={() => setSelectedBrand(brandName)}
                className={cn(
                  "cursor-pointer rounded-md border px-2 py-0.5 text-[10px] font-medium transition",
                  selectedBrand === brandName
                    ? "border-primary bg-primary/10 text-primary font-semibold"
                    : "border-border/60 bg-muted/40 text-muted-foreground hover:bg-muted",
                )}
              >
                {brandName}
              </span>
            ))}
            {item.brands.length > 3 && (
              <span className="text-[10px] text-muted-foreground">+{item.brands.length - 3}</span>
            )}
          </div>
        )}

        {/* Pricing Display / Inline Custom Rate Editor */}
        <div className="mt-4 rounded-xl border border-border/80 bg-muted/30 p-3.5">
          {isEditing ? (
            <div className="space-y-2">
              <label className="text-xs font-bold text-foreground">
                Enter Supplier Rate ({item.unit})
              </label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <span className="absolute left-3 top-2 text-xs font-bold text-muted-foreground">
                    ₹
                  </span>
                  <input
                    type="number"
                    value={draftRate}
                    onChange={(e) => setDraftRate(e.target.value)}
                    placeholder="Enter rate"
                    className="w-full rounded-lg border border-input bg-background py-1.5 pl-7 pr-3 text-sm font-semibold tabular-nums focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    autoFocus
                  />
                </div>
                <button
                  type="button"
                  onClick={handleSave}
                  className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-baseline justify-between">
                <div>
                  <span className="text-2xl font-extrabold tracking-tight text-foreground">
                    {formatINR(priceData.price)}
                  </span>
                  <span className="ml-1.5 text-xs font-medium text-muted-foreground">
                    / {item.unit}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  {isCustom ? (
                    <button
                      type="button"
                      onClick={handleReset}
                      title="Reset to market rate"
                      className="inline-flex items-center gap-1 rounded-md border border-purple-300 bg-purple-100/60 px-2 py-1 text-[11px] font-semibold text-purple-800 transition hover:bg-purple-200 dark:border-purple-700 dark:bg-purple-950 dark:text-purple-300"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Reset
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setDraftRate(String(priceData.price));
                        setIsEditing(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1 text-[11px] font-semibold text-foreground shadow-2xs transition hover:border-primary/50 hover:bg-muted"
                    >
                      <Pencil className="h-3 w-3 text-muted-foreground" />
                      Use My Rate
                    </button>
                  )}
                </div>
              </div>

              {/* Price Range Indicators (Lowest, Average, Highest) */}
              {!isCustom && priceData.priceRange && (
                <div className="mt-3 pt-2.5 border-t border-border/50">
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-0.5">
                      <TrendingDown className="h-3 w-3 text-emerald-500" />
                      Low: {formatINR(priceData.priceRange.min)}
                    </span>
                    <span className="font-semibold text-foreground">
                      Avg: {formatINR(priceData.priceRange.avg)}
                    </span>
                    <span className="flex items-center gap-0.5">
                      <TrendingUp className="h-3 w-3 text-amber-500" />
                      High: {formatINR(priceData.priceRange.max)}
                    </span>
                  </div>
                  {/* Visual Bar */}
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-border/60">
                    <div className="h-full w-2/3 rounded-full bg-primary/70 mx-auto" />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Location & Honest Reference Details */}
        <div className="mt-3.5 space-y-1 text-xs">
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
            <span className="font-semibold text-foreground">{priceData.city}</span>
            <span>·</span>
            <span>{priceData.state}</span>
          </div>

          {/* If nearest reference market */}
          {priceData.rateType === "NEAREST MARKET REFERENCE" && priceData.referenceMarket && (
            <div className="rounded-lg border border-amber-300/60 bg-amber-50/50 p-2 text-[11px] leading-snug text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/20 dark:text-amber-300">
              <span className="font-bold">Local live rate unavailable: </span>
              Referencing wholesale hub in{" "}
              <strong>
                {priceData.referenceMarket.city}, {priceData.referenceMarket.state}
              </strong>
              {priceData.referenceMarket.distanceKm
                ? ` (~${priceData.referenceMarket.distanceKm} km away)`
                : ""}
            </div>
          )}

          {isCustom && (
            <div className="rounded-lg border border-purple-200 bg-purple-50/60 p-2 text-[11px] leading-snug text-purple-900 dark:border-purple-800 dark:bg-purple-950/30 dark:text-purple-300">
              <span className="font-bold">Custom Supplier Quote: </span>
              Takes highest priority (Priority 1) over regional benchmarks.
            </div>
          )}
        </div>
      </div>

      {/* Footer: Source & Timestamp */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3 text-[11px] text-muted-foreground">
        <span className="truncate max-w-[180px]" title={priceData.source}>
          {priceData.source}
        </span>
        <span className="inline-flex items-center gap-1 shrink-0 font-medium">
          <Clock className="h-3 w-3" />
          {priceData.updatedAt}
        </span>
      </div>
    </div>
  );
}
