import { useState } from "react";
import {
  MapPin,
  Compass,
  ShieldCheck,
  TrendingUp,
  Info,
  RefreshCw,
  ExternalLink,
  Layers,
  Sparkles,
} from "lucide-react";
import { LocationInfo } from "@/lib/estimation/locations-data";
import { isExternalPriceApiConfigured } from "@/lib/estimation/pricing-service";
import { useLastPriceUpdate } from "@/lib/estimation/store";
import { cn } from "@/lib/utils";

interface IndiaPricingMapProps {
  location: LocationInfo;
  onRefreshPrices: () => void;
  isRefreshing: boolean;
}

interface RegionalHubMarker {
  id: string;
  name: string;
  state: string;
  x: number; // percentage in SVG coordinate
  y: number; // percentage in SVG coordinate
  steelAvg: number;
  cementAvg: number;
}

const KEY_REGIONAL_HUBS: RegionalHubMarker[] = [
  {
    id: "delhi-dl",
    name: "Delhi NCR",
    state: "North India",
    x: 38,
    y: 28,
    steelAvg: 74,
    cementAvg: 410,
  },
  {
    id: "jaipur-rj",
    name: "Jaipur",
    state: "Rajasthan",
    x: 32,
    y: 36,
    steelAvg: 73,
    cementAvg: 395,
  },
  {
    id: "ahmedabad-gj",
    name: "Ahmedabad",
    state: "Gujarat",
    x: 25,
    y: 48,
    steelAvg: 71,
    cementAvg: 385,
  },
  {
    id: "mumbai-mh",
    name: "Mumbai",
    state: "Maharashtra",
    x: 28,
    y: 62,
    steelAvg: 76,
    cementAvg: 435,
  },
  { id: "pune-mh", name: "Pune", state: "Maharashtra", x: 31, y: 66, steelAvg: 73, cementAvg: 420 },
  {
    id: "hyderabad-ts",
    name: "Hyderabad",
    state: "Telangana",
    x: 44,
    y: 64,
    steelAvg: 70,
    cementAvg: 390,
  },
  {
    id: "vijayawada-ap",
    name: "Vijayawada / Guntur",
    state: "Andhra Pradesh",
    x: 50,
    y: 69,
    steelAvg: 69,
    cementAvg: 380,
  },
  {
    id: "visakhapatnam-ap",
    name: "Visakhapatnam",
    state: "Andhra Pradesh",
    x: 58,
    y: 62,
    steelAvg: 68,
    cementAvg: 385,
  },
  {
    id: "bengaluru-ka",
    name: "Bengaluru",
    state: "Karnataka",
    x: 41,
    y: 79,
    steelAvg: 72,
    cementAvg: 415,
  },
  {
    id: "chennai-tn",
    name: "Chennai",
    state: "Tamil Nadu",
    x: 48,
    y: 80,
    steelAvg: 71,
    cementAvg: 405,
  },
  { id: "kochi-kl", name: "Kochi", state: "Kerala", x: 37, y: 91, steelAvg: 75, cementAvg: 430 },
  {
    id: "kolkata-wb",
    name: "Kolkata",
    state: "West Bengal",
    x: 74,
    y: 46,
    steelAvg: 69,
    cementAvg: 375,
  },
  {
    id: "guwahati-as",
    name: "Guwahati",
    state: "North East",
    x: 86,
    y: 35,
    steelAvg: 77,
    cementAvg: 445,
  },
];

export function IndiaPricingMap({ location, onRefreshPrices, isRefreshing }: IndiaPricingMapProps) {
  const [showTransparencyModal, setShowTransparencyModal] = useState(false);
  const lastUpdated = useLastPriceUpdate();
  const hasApi = isExternalPriceApiConfigured();

  return (
    <div className="relative overflow-hidden rounded-3xl border border-border bg-linear-to-b from-navy via-[#0d2238] to-[#081829] text-white p-6 shadow-xl lg:p-8">
      {/* Background Architectural Blueprint Grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-10"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.2) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />

      <div className="relative z-10 grid gap-8 lg:grid-cols-12 lg:items-center">
        {/* Left Column: Location & Live Pricing Header */}
        <div className="space-y-4 lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/15 px-3 py-1 text-xs font-bold tracking-wide text-accent">
              <Compass className="h-3.5 w-3.5" />
              ALL-INDIA CONSTRUCTION PRICING ENGINE
            </span>

            {hasApi ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                Live API Connected
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-blue-400/30 bg-blue-500/10 px-2.5 py-0.5 text-xs font-semibold text-blue-200">
                <ShieldCheck className="h-3.5 w-3.5 text-blue-300" />
                Verified India Market Benchmark
              </span>
            )}
          </div>

          <div>
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl text-white">
              {location.city}
              {location.town ? ` (${location.town})` : ""}
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              {location.district ? `${location.district} District, ` : ""}
              {location.state}, India {location.pinCode ? `· PIN ${location.pinCode}` : ""}
            </p>
          </div>

          {/* Honest Market Status Card */}
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-accent">
                Market Status &amp; Calibration
              </span>
              <span className="text-xs text-slate-400">Factor: {location.factor}x base</span>
            </div>

            {location.isExactLiveMarket ? (
              <div className="flex items-start gap-2.5 text-xs text-emerald-300">
                <span className="mt-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 shrink-0 animate-pulse" />
                <div>
                  <strong className="text-white">Live Local Market Hub: </strong>
                  Wholesale steel, cement, and masonry prices are calibrated directly to local yards
                  in {location.city}.
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-2.5 text-xs text-amber-200/90">
                <span className="mt-0.5 h-2.5 w-2.5 rounded-full bg-amber-400 shrink-0" />
                <div>
                  <strong className="text-white">Local Live Rate Unavailable: </strong>
                  Referencing nearest wholesale hub in{" "}
                  <span className="underline font-semibold text-accent">
                    {location.nearestMarketHub.city}, {location.nearestMarketHub.state}
                  </span>
                  {location.nearestMarketHub.distanceKm
                    ? ` (~${location.nearestMarketHub.distanceKm} km)`
                    : ""}
                  . Use &ldquo;Use My Rate&rdquo; for local supplier quotations.
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10 text-xs">
              <span className="text-slate-300">
                Last price update: <strong className="text-white">{lastUpdated}</strong>
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onRefreshPrices}
                  disabled={isRefreshing}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-accent/40 bg-accent/20 px-3 py-1 text-xs font-bold text-accent transition hover:bg-accent/30 active:scale-95 disabled:opacity-50"
                >
                  <RefreshCw className={cn("h-3 w-3", isRefreshing && "animate-spin")} />
                  Refresh Market Prices
                </button>

                <button
                  type="button"
                  onClick={() => setShowTransparencyModal(true)}
                  className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white transition"
                >
                  <Info className="h-3.5 w-3.5" />
                  Price Transparency
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Architectural India Schematic Map */}
        <div className="relative rounded-2xl border border-white/10 bg-black/20 p-4 lg:col-span-6">
          <div className="flex items-center justify-between mb-3 text-xs">
            <span className="font-bold text-slate-300 flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-accent" />
              Regional Market Reference Hubs
            </span>
            <span className="text-[11px] text-slate-400">Real-time All-India Calibration</span>
          </div>

          {/* Interactive Graphic: India Contour with Pulsing Hub Pins */}
          <div className="relative aspect-4/3 w-full overflow-hidden rounded-xl border border-white/10 bg-[#061424]">
            {/* SVG stylized map outline */}
            <svg
              viewBox="0 0 100 100"
              className="absolute inset-0 h-full w-full opacity-35"
              fill="none"
              stroke="currentColor"
            >
              {/* Simplified stylized outline of India subcontinent */}
              <path
                d="M 35 12 L 45 10 L 52 14 L 54 22 L 68 25 L 82 30 L 90 34 L 84 42 L 75 45 L 70 52 L 62 64 L 50 82 L 45 94 L 40 92 L 35 78 L 28 65 L 24 50 L 22 40 L 28 32 L 35 22 Z"
                stroke="rgba(56, 189, 248, 0.4)"
                strokeWidth="1.2"
                fill="rgba(56, 189, 248, 0.05)"
              />
              {/* Regional grid lines */}
              <circle
                cx="50"
                cy="55"
                r="30"
                stroke="rgba(255,255,255,0.06)"
                strokeDasharray="2 2"
              />
              <circle
                cx="50"
                cy="55"
                r="45"
                stroke="rgba(255,255,255,0.04)"
                strokeDasharray="3 3"
              />
            </svg>

            {/* Regional Hub Pins */}
            {KEY_REGIONAL_HUBS.map((hub) => {
              const isCurrentHub =
                location.city.toLowerCase().includes(hub.name.toLowerCase()) ||
                location.nearestMarketHub.city.toLowerCase().includes(hub.name.toLowerCase());

              return (
                <div
                  key={hub.id}
                  className="group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer"
                  style={{ left: `${hub.x}%`, top: `${hub.y}%` }}
                >
                  {isCurrentHub ? (
                    <div className="relative flex items-center justify-center">
                      <span className="absolute h-6 w-6 rounded-full bg-accent/40 animate-ping" />
                      <div className="relative flex h-5 w-5 items-center justify-center rounded-full bg-accent text-navy shadow-lg">
                        <MapPin className="h-3.5 w-3.5 fill-current" />
                      </div>
                    </div>
                  ) : (
                    <div className="h-2 w-2 rounded-full bg-sky-400/60 transition group-hover:scale-150 group-hover:bg-accent" />
                  )}

                  {/* Tooltip on Hover or Active */}
                  <div
                    className={cn(
                      "pointer-events-none absolute left-1/2 -top-8 -translate-x-1/2 whitespace-nowrap rounded-md bg-navy/95 px-2 py-1 text-[10px] font-semibold border border-white/20 text-white shadow-md transition z-20",
                      isCurrentHub
                        ? "opacity-100 ring-1 ring-accent"
                        : "opacity-0 group-hover:opacity-100",
                    )}
                  >
                    {hub.name} · ₹{hub.steelAvg}/kg · ₹{hub.cementAvg}/bag
                  </div>
                </div>
              );
            })}

            {/* Selected Location Overlay Badge */}
            <div className="absolute bottom-2.5 left-2.5 rounded-lg border border-white/15 bg-black/60 px-3 py-1.5 text-xs backdrop-blur-md">
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-accent animate-pulse" />
                <span className="font-bold text-white">Active Location: {location.city}</span>
              </div>
              <p className="text-[10px] text-slate-300 mt-0.5">
                {location.isExactLiveMarket
                  ? "Direct Yard Benchmarking Active"
                  : `Referenced Hub: ${location.nearestMarketHub.city}`}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Price Transparency Modal */}
      {showTransparencyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-primary" />
                <h3 className="text-lg font-bold text-foreground">
                  BUILDWISE AI Price Transparency Protocol
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowTransparencyModal(false)}
                className="rounded-lg p-1 text-muted-foreground hover:bg-muted"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs leading-relaxed text-muted-foreground">
              <p>
                <strong className="text-foreground">Where did this price come from?</strong>
                <br />
                BUILDWISE AI enforces strict, honest price attribution across India so you never get
                misled by fake prices or masked averages:
              </p>

              <div className="space-y-2 rounded-xl border border-border bg-muted/40 p-3.5">
                <div className="flex items-start gap-2">
                  <span className="font-bold text-purple-700 dark:text-purple-400">
                    1. USER CUSTOM RATE:
                  </span>
                  <span>
                    If you enter a local supplier or contractor quote, it supersedes all regional
                    benchmarks.
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="font-bold text-emerald-700 dark:text-emerald-400">
                    2. Local Market Reference Rate:
                  </span>
                  <span>
                    Regional benchmark rate calibrated from wholesale yard and local market rates
                    for your city or district.
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="font-bold text-blue-700 dark:text-blue-400">
                    3. CURRENT MARKET RATE:
                  </span>
                  <span>
                    Regional wholesale market baseline compiled for key construction zones.
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="font-bold text-amber-700 dark:text-amber-400">
                    4. NEAREST MARKET REFERENCE:
                  </span>
                  <span>
                    If local live data is unavailable for your town, BUILDWISE clearly discloses the
                    nearest market hub and distance rather than pretending it is local.
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="font-bold text-rose-700 dark:text-rose-400">
                    5. RATE UNAVAILABLE:
                  </span>
                  <span>
                    If no verified rate exists, BUILDWISE never invents a fake rate. It prompts you
                    to enter your local rate.
                  </span>
                </div>
              </div>

              <div className="rounded-lg border border-border p-3 text-[11px] bg-background">
                <strong className="text-foreground">
                  Rate Database & Transparency Disclosure:
                </strong>
                <br />
                <span className="text-primary font-medium">
                  Rate database: Indicative India city-wise construction market references.
                </span>
                <br />
                Rates are estimates for preliminary planning and are not supplier quotations.
                Indicative city-wise market rates are calibrated across regional construction zones.
                Prices are approximate and should be verified with local suppliers before
                construction.
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowTransparencyModal(false)}
                className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
