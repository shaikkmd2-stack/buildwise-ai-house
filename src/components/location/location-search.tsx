import { useState, useRef, useEffect } from "react";
import { Search, MapPin, Check, Building2, Compass, AlertCircle, X } from "lucide-react";
import { LocationInfo, searchIndianLocations } from "@/lib/estimation/locations-data";
import { cn } from "@/lib/utils";

interface LocationSearchProps {
  value: LocationInfo;
  onChange: (location: LocationInfo) => void;
  className?: string;
  showQuickChips?: boolean;
}

const QUICK_CHIPS: { label: string; query: string }[] = [
  { label: "Guntur", query: "Guntur" },
  { label: "Tenali", query: "Tenali" },
  { label: "Mangalagiri", query: "Mangalagiri" },
  { label: "Vijayawada", query: "Vijayawada" },
  { label: "Ongole", query: "Ongole" },
  { label: "Visakhapatnam", query: "Visakhapatnam" },
  { label: "Tirupati", query: "Tirupati" },
  { label: "Hyderabad", query: "Hyderabad" },
  { label: "Warangal", query: "Warangal" },
  { label: "Karimnagar", query: "Karimnagar" },
  { label: "Bengaluru", query: "Bengaluru" },
  { label: "Chennai", query: "Chennai" },
  { label: "Mumbai", query: "Mumbai" },
  { label: "New Delhi", query: "New Delhi" },
];

export function LocationSearch({
  value,
  onChange,
  className,
  showQuickChips = true,
}: LocationSearchProps) {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [results, setResults] = useState<LocationInfo[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Update search results on query change
  useEffect(() => {
    if (isOpen) {
      const hits = searchIndianLocations(query);
      setResults(hits);
    }
  }, [query, isOpen]);

  function handleSelect(loc: LocationInfo) {
    onChange(loc);
    setQuery("");
    setIsOpen(false);
  }

  function handleQuickSelect(chipQuery: string) {
    const hits = searchIndianLocations(chipQuery);
    if (hits.length > 0) {
      onChange(hits[0]);
      setIsOpen(false);
    }
  }

  return (
    <div ref={containerRef} className={cn("relative w-full space-y-2.5", className)}>
      {/* Current Active Location Pill */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/20 bg-primary/5 p-3.5 shadow-sm transition-all sm:p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <MapPin className="h-5 w-5 text-accent" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-base font-bold text-foreground">
                {value.town ? `${value.city} (${value.town})` : value.city}
              </span>
              <span className="rounded-md bg-secondary px-2 py-0.5 text-xs font-semibold text-secondary-foreground">
                {value.state}
              </span>
              {value.pinCode && (
                <span className="rounded-md border border-border bg-background px-1.5 py-0.5 text-xs font-medium text-muted-foreground">
                  PIN: {value.pinCode}
                </span>
              )}
              <span className="rounded-md bg-accent/20 px-1.5 py-0.5 text-[11px] font-semibold text-accent-foreground">
                India
              </span>
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
              {value.isExactLiveMarket ? (
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  Live Local Market Hub
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  Local rate unverified · Reference market:{" "}
                  <strong className="text-foreground">
                    {value.nearestMarketHub.city}, {value.nearestMarketHub.state}
                  </strong>
                  {value.nearestMarketHub.distanceKm
                    ? ` (~${value.nearestMarketHub.distanceKm} km)`
                    : ""}
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setIsOpen(true);
            setQuery("");
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground shadow-xs transition hover:bg-muted hover:border-primary/40"
        >
          <Search className="h-3.5 w-3.5 text-muted-foreground" />
          Change Location
        </button>
      </div>

      {/* Search Input Box */}
      <div className="relative">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={query}
            onFocus={() => setIsOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
            }}
            placeholder="Search your city, town, district or PIN code (e.g. Guntur, Tenali, 520001)..."
            className="w-full rounded-xl border border-input bg-background py-2.5 pl-10 pr-10 text-sm placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-3 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Dropdown Results */}
        {isOpen && (
          <div className="absolute z-50 mt-1.5 max-h-80 w-full overflow-y-auto rounded-xl border border-border bg-popover p-1.5 shadow-xl">
            <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              {query ? "Matching Indian Locations" : "All-India Construction Locations"}
            </div>

            {results.length === 0 ? (
              <div className="p-4 text-center text-sm text-muted-foreground">
                <p>No matching city or town found.</p>
                <button
                  type="button"
                  onClick={() => {
                    const customLoc = searchIndianLocations(query)[0];
                    if (customLoc) handleSelect(customLoc);
                  }}
                  className="mt-2 text-xs font-semibold text-primary underline"
                >
                  Use &ldquo;{query}&rdquo; as Custom Location
                </button>
              </div>
            ) : (
              <div className="space-y-1">
                {results.map((item) => {
                  const isSelected = item.id === value.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item)}
                      className={cn(
                        "flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition",
                        isSelected
                          ? "bg-primary/10 text-primary font-semibold"
                          : "hover:bg-muted text-foreground",
                      )}
                    >
                      <div className="flex items-start gap-2.5">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary/70" />
                        <div>
                          <div className="flex items-center gap-1.5 font-medium">
                            <span>{item.city}</span>
                            {item.town && (
                              <span className="text-xs text-muted-foreground">({item.town})</span>
                            )}
                            {item.pinCode && (
                              <span className="rounded bg-muted px-1.5 py-0.2 text-[11px] text-muted-foreground">
                                {item.pinCode}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {item.district ? `${item.district} Dist, ` : ""}
                            {item.state}, India
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2 text-right">
                        {item.isExactLiveMarket ? (
                          <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                            Live Yard Hub
                          </span>
                        ) : (
                          <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                            Ref: {item.nearestMarketHub.city}
                          </span>
                        )}
                        {isSelected && <Check className="h-4 w-4 text-primary" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Quick Select Chips */}
      {showQuickChips && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] font-semibold text-muted-foreground">Quick hubs:</span>
          {QUICK_CHIPS.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={() => handleQuickSelect(chip.query)}
              className={cn(
                "rounded-full border px-2.5 py-1 text-[11px] font-medium transition",
                value.city.toLowerCase().includes(chip.label.toLowerCase())
                  ? "border-primary bg-primary text-primary-foreground font-semibold"
                  : "border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground",
              )}
            >
              {chip.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
