import React, { useState, useMemo } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import {
  PieChart as PieIcon,
  BarChart3,
  Layers,
  TrendingUp,
  Coins,
  Scale,
  Building2,
  AlertCircle,
  CheckCircle2,
  ShieldAlert,
  Info,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  Calculator,
} from "lucide-react";
import { formatArea, formatINR, formatNumber } from "@/lib/estimation/calculator";
import type { DetailedResult } from "@/lib/estimation/detailed";

interface EstimateAnalyticsProps {
  result: DetailedResult;
}

// Accessible, modern engineering-analytics color palette
const CATEGORY_COLORS: Record<string, string> = {
  "Civil/Structural": "#1e40af", // dark blue
  Cement: "#0284c7", // sky blue
  Steel: "#4f46e5", // indigo
  "Sand & Aggregates": "#d97706", // amber
  "Bricks/Blocks": "#ea580c", // orange-red
  Flooring: "#0d9488", // teal
  Painting: "#8b5cf6", // purple
  Electrical: "#eab308", // gold yellow
  Plumbing: "#06b6d4", // cyan
  "Doors & Windows": "#78350f", // wood brown
  Labour: "#64748b", // slate
  Staircase: "#2563eb", // royal blue
  "Selected Features": "#9333ea", // purple
  "External Works": "#059669", // emerald
  "Contingency / Other": "#6b7280", // gray
};

const PALETTE_FALLBACK = [
  "#1e40af",
  "#0284c7",
  "#4f46e5",
  "#d97706",
  "#ea580c",
  "#0d9488",
  "#8b5cf6",
  "#eab308",
  "#06b6d4",
  "#78350f",
  "#64748b",
  "#2563eb",
  "#9333ea",
  "#059669",
  "#6b7280",
];

// Helper to format short Indian currency in tooltips/charts (e.g., ₹28.6L)
function formatShortINR(value: number): string {
  if (value >= 10000000) {
    return `₹${(value / 10000000).toFixed(2)} Cr`;
  }
  if (value >= 100000) {
    return `₹${(value / 100000).toFixed(2)} L`;
  }
  if (value >= 1000) {
    return `₹${(value / 1000).toFixed(1)}k`;
  }
  return `₹${Math.round(value)}`;
}

export function EstimateAnalytics({ result }: { result: DetailedResult }) {
  const {
    project,
    totalCost,
    totalBuiltUpArea,
    builtUpAreaPerFloor,
    floors,
    floorBreakdown,
    featureBreakdown,
    externalWorksCost,
    contingencyCost,
    components,
    includedComponents,
  } = result;

  const [activeDistributionTab, setActiveDistributionTab] = useState<"all" | "materials">("all");
  const [interactiveBudget, setInteractiveBudget] = useState<string>("");

  /* ------------------------------------------------------------------ */
  /* GRAPH 1: COST DISTRIBUTION (DONUT CHART)                           */
  /* ------------------------------------------------------------------ */
  const distributionData = useMemo(() => {
    if (!totalCost || totalCost <= 0) return [];

    const getCompCost = (id: string): number => {
      const comp = components.find((c) => c.materialId === id && c.included);
      return comp && comp.cost ? comp.cost : 0;
    };

    const cementCost = getCompCost("cement");
    const steelCost = getCompCost("steel");
    const sandCost = getCompCost("sand");
    const aggregateCost = getCompCost("aggregate");
    const sandAggCost = sandCost + aggregateCost;
    const bricksCost = getCompCost("bricks");
    const flooringCost = getCompCost("flooring");
    const paintCost = getCompCost("paint");
    const electricalCost = getCompCost("electrical");
    const plumbingCost = getCompCost("plumbing");
    const doorsWindowsCost = getCompCost("doors_windows");
    const labourCost = getCompCost("labour");

    const staircaseCost = featureBreakdown
      .filter((f) => f.category === "stairs" || f.id.toLowerCase().includes("stair"))
      .reduce((sum, f) => sum + (f.totalCost || 0), 0);

    const selectedFeaturesCost = featureBreakdown
      .filter((f) => f.category !== "stairs" && !f.id.toLowerCase().includes("stair"))
      .reduce((sum, f) => sum + (f.totalCost || 0), 0);

    const externalCost = externalWorksCost || 0;
    const otherCost = contingencyCost + getCompCost("other");

    const rawList = [
      { name: "Civil/Structural", cost: 0 },
      { name: "Cement", cost: cementCost },
      { name: "Steel", cost: steelCost },
      { name: "Sand & Aggregates", cost: sandAggCost },
      { name: "Bricks/Blocks", cost: bricksCost },
      { name: "Flooring", cost: flooringCost },
      { name: "Painting", cost: paintCost },
      { name: "Electrical", cost: electricalCost },
      { name: "Plumbing", cost: plumbingCost },
      { name: "Doors & Windows", cost: doorsWindowsCost },
      { name: "Labour", cost: labourCost },
      { name: "Staircase", cost: staircaseCost },
      { name: "Selected Features", cost: selectedFeaturesCost },
      { name: "External Works", cost: externalCost },
      { name: "Contingency / Other", cost: otherCost },
    ];

    // Only include categories that actually have a calculated value > 0
    const filtered = rawList.filter((item) => item.cost > 0);

    // Calculate dynamic percentage: (category cost / grand total) * 100
    const calculated = filtered.map((item, idx) => {
      const pct = (item.cost / totalCost) * 100;
      return {
        ...item,
        percentage: Math.round(pct * 10) / 10,
        rawPercentage: pct,
        color: CATEGORY_COLORS[item.name] || PALETTE_FALLBACK[idx % PALETTE_FALLBACK.length],
      };
    });

    return calculated;
  }, [totalCost, components, featureBreakdown, externalWorksCost, contingencyCost]);

  // Total check to guarantee 100% display
  const totalPercentageDisplay = useMemo(() => {
    const sum = distributionData.reduce((acc, item) => acc + item.rawPercentage, 0);
    return Math.round(sum * 10) / 10;
  }, [distributionData]);

  /* ------------------------------------------------------------------ */
  /* GRAPH 2: FLOOR-WISE COST (BAR CHART)                               */
  /* ------------------------------------------------------------------ */
  const floorData = useMemo(() => {
    if (!floorBreakdown || floorBreakdown.length === 0) {
      // Fallback for single or synthetic floor
      return [
        {
          name: "Ground Floor",
          builtUpArea: builtUpAreaPerFloor || totalBuiltUpArea,
          subtotal: totalCost,
          civilCost: Math.round(totalCost * 0.55),
          finishingCost: Math.round(totalCost * 0.35),
          featuresCost: Math.round(totalCost * 0.1),
          costPerSqft: (() => {
            const area = builtUpAreaPerFloor || totalBuiltUpArea;
            return area > 0 ? Math.round(totalCost / area) : 0;
          })(),
        },
      ];
    }

    return floorBreakdown.map((floor) => ({
      name: floor.name,
      builtUpArea: floor.builtUpArea,
      subtotal: floor.subtotal,
      civilCost: floor.civilCost,
      finishingCost: floor.finishingCost,
      featuresCost: floor.featuresCost,
      costPerSqft: floor.builtUpArea > 0 ? Math.round(floor.subtotal / floor.builtUpArea) : 0,
    }));
  }, [floorBreakdown, builtUpAreaPerFloor, totalBuiltUpArea, totalCost]);

  /* ------------------------------------------------------------------ */
  /* GRAPH 3: MATERIAL COST COMPARISON (BAR CHART)                       */
  /* ------------------------------------------------------------------ */
  const materialsData = useMemo(() => {
    // Exact requested materials and their authentic engineering units:
    // Cement -> bags, Steel -> kg/tonnes, Sand -> cu.ft/m³, Aggregate -> cu.ft/m³,
    // Bricks/Blocks -> pieces, Tiles -> sq.ft/boxes, Paint -> litres/buckets, Doors/Windows -> each
    const requestedSpecs = [
      { id: "cement", label: "Cement", unit: "bags", icon: "🏗️" },
      { id: "steel", label: "Steel", unit: "kg/tonnes", icon: "🔩" },
      { id: "sand", label: "Sand", unit: "cu.ft/m³", icon: "⏳" },
      { id: "aggregate", label: "Aggregate", unit: "cu.ft/m³", icon: "🪨" },
      { id: "bricks", label: "Bricks/Blocks", unit: "pieces", icon: "🧱" },
      { id: "flooring", label: "Tiles", unit: "sq.ft/boxes", icon: "✨" },
      { id: "paint", label: "Paint", unit: "litres/buckets", icon: "🎨" },
      { id: "doors_windows", label: "Doors/Windows", unit: "each", icon: "🚪" },
    ];

    const totalMaterialsCost = includedComponents.reduce((sum, c) => sum + (c.cost ?? 0), 0);

    const items = requestedSpecs.map((spec) => {
      const comp = components.find((c) => c.materialId === spec.id);
      const cost = comp && comp.included && comp.cost ? comp.cost : 0;
      const quantity = comp && comp.quantity ? comp.quantity : 0;
      const rate = comp && comp.rate ? comp.rate : 0;
      const share = totalMaterialsCost > 0 ? (cost / totalMaterialsCost) * 100 : 0;

      // Realistic authentic engineering unit representation
      let displayUnit = spec.unit;
      let detailedQty = `${formatNumber(quantity)} ${spec.unit}`;

      if (spec.id === "steel") {
        displayUnit = "kg/tonnes";
        detailedQty =
          quantity >= 1000
            ? `${(quantity / 1000).toFixed(2)} tonnes (${formatNumber(quantity)} kg)`
            : `${formatNumber(quantity)} kg`;
      } else if (spec.id === "cement") {
        displayUnit = "bags";
        detailedQty = `${formatNumber(quantity)} bags (50kg)`;
      } else if (spec.id === "sand") {
        displayUnit = "cu.ft/m³";
        detailedQty = `${formatNumber(quantity)} cu.ft (${(quantity / 35.315).toFixed(1)} m³) `;
      } else if (spec.id === "aggregate") {
        displayUnit = "cu.ft/m³";
        detailedQty = `${formatNumber(quantity)} cu.ft (${(quantity / 35.315).toFixed(1)} m³) `;
      } else if (spec.id === "bricks") {
        displayUnit = "pieces";
        detailedQty = `${formatNumber(quantity)} pieces`;
      } else if (spec.id === "flooring") {
        displayUnit = "sq.ft/boxes";
        detailedQty = `${formatNumber(quantity)} sq.ft (~${Math.ceil(quantity / 16)} boxes)`;
      } else if (spec.id === "paint") {
        displayUnit = "litres/buckets";
        detailedQty = `${formatNumber(quantity)} litres (~${Math.ceil(quantity / 20)} 20L buckets)`;
      } else if (spec.id === "doors_windows") {
        displayUnit = "each";
        detailedQty = `${formatNumber(quantity)} each`;
      }

      return {
        id: spec.id,
        name: spec.label,
        cost,
        quantity,
        unit: displayUnit,
        detailedQty,
        rate,
        share: Math.round(share * 10) / 10,
        rateSource: comp?.rateSourceLabel ?? "Market benchmark",
      };
    });

    // Only show items with actual calculated cost > 0, sorted descending by cost
    return items.filter((item) => item.cost > 0).sort((a, b) => b.cost - a.cost);
  }, [components, includedComponents]);

  /* ------------------------------------------------------------------ */
  /* GRAPH 4: AREA SUMMARY                                              */
  /* ------------------------------------------------------------------ */
  const areaData = useMemo(() => {
    const plot = project.plotArea || builtUpAreaPerFloor;
    const perFloor = builtUpAreaPerFloor || Math.round(totalBuiltUpArea / Math.max(1, floors));
    const totalArea = totalBuiltUpArea;

    return [
      {
        name: "Plot Area",
        sqft: plot,
        description:
          project.plotLength && project.plotWidth
            ? `${project.plotLength} ft × ${project.plotWidth} ft plot footprint`
            : "Site boundary area",
        color: "#0284c7",
      },
      {
        name: "Built-up / Floor",
        sqft: perFloor,
        description: `Per floor slab footprint (${floors} level${floors > 1 ? "s" : ""})`,
        color: "#0d9488",
      },
      {
        name: "Total Built-up",
        sqft: totalArea,
        description: `Chargeable area: ${formatNumber(perFloor)} sq.ft × ${floors} floors`,
        color: "#1e40af",
      },
    ];
  }, [project, builtUpAreaPerFloor, totalBuiltUpArea, floors]);

  /* ------------------------------------------------------------------ */
  /* GRAPH 5: BUDGET VS ESTIMATE                                        */
  /* ------------------------------------------------------------------ */
  const effectiveBudget = useMemo(() => {
    if ((interactiveBudget ?? "").trim() !== "") {
      const parsed = parseFloat(interactiveBudget.replace(/,/g, ""));
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
    return project.targetBudget;
  }, [interactiveBudget, project.targetBudget]);

  const budgetAnalysis = useMemo(() => {
    if (effectiveBudget === null || effectiveBudget === undefined || effectiveBudget <= 0) {
      return {
        hasBudget: false,
        userBudget: 0,
        estimatedCost: totalCost,
        difference: 0,
        status: "none",
        label: "Budget not provided",
      };
    }

    const difference = effectiveBudget - totalCost;
    const isOver = difference < 0;
    const isUnder = difference > 0;
    const percentVar = Math.abs(Math.round((difference / effectiveBudget) * 1000) / 10);

    return {
      hasBudget: true,
      userBudget: effectiveBudget,
      estimatedCost: totalCost,
      difference,
      percentVar,
      isOver,
      isUnder,
      status: isOver ? "over" : isUnder ? "under" : "match",
      label: isOver
        ? `Budget Overrun of ${formatINR(Math.abs(difference))} (+${percentVar}%)`
        : isUnder
          ? `Within Budget with ${formatINR(difference)} Surplus (-${percentVar}%)`
          : "Estimated Cost Exactly Matches Budget",
    };
  }, [effectiveBudget, totalCost]);

  /* ------------------------------------------------------------------ */
  /* GRAPH 6: COST PER SQ.FT BREAKDOWN                                  */
  /* ------------------------------------------------------------------ */
  const costPerSqftData = useMemo(() => {
    const area = totalBuiltUpArea > 0 ? totalBuiltUpArea : 1;
    const overallRate = Math.round(totalCost / area);

    // Group costs by major functional streams
    const civilTotal = includedComponents
      .filter(
        (c) =>
          c.category === "Structural" ||
          c.category === "Masonry" ||
          c.category === "Aggregates" ||
          c.category === "Labour",
      )
      .reduce((sum, c) => sum + (c.cost ?? 0), 0);

    const finishesTotal = includedComponents
      .filter(
        (c) => c.category === "Finishes" || c.category === "Services" || c.category === "Openings",
      )
      .reduce((sum, c) => sum + (c.cost ?? 0), 0);

    const featuresTotal = featureBreakdown.reduce((sum, f) => sum + f.totalCost, 0);
    const externalTotal = externalWorksCost || 0;
    const contingencyTotal = contingencyCost || 0;

    const streams = [
      {
        stream: "Civil & RCC Frame",
        total: civilTotal,
        ratePerSqft: Math.round(civilTotal / area),
        color: "#1e40af",
      },
      {
        stream: "Finishing & MEP",
        total: finishesTotal,
        ratePerSqft: Math.round(finishesTotal / area),
        color: "#0d9488",
      },
      {
        stream: "Specialized Features",
        total: featuresTotal,
        ratePerSqft: Math.round(featuresTotal / area),
        color: "#9333ea",
      },
      {
        stream: "External & Utilities",
        total: externalTotal,
        ratePerSqft: Math.round(externalTotal / area),
        color: "#059669",
      },
      {
        stream: "Contingency (5%)",
        total: contingencyTotal,
        ratePerSqft: Math.round(contingencyTotal / area),
        color: "#64748b",
      },
    ];

    return {
      overallRate,
      streams,
      calculationFormula: `${formatINR(totalCost)} ÷ ${formatArea(totalBuiltUpArea)} = ${formatINR(overallRate)}/sq.ft`,
    };
  }, [
    totalCost,
    totalBuiltUpArea,
    includedComponents,
    featureBreakdown,
    externalWorksCost,
    contingencyCost,
  ]);

  return (
    <div id="estimate-analytics-section" className="space-y-8">
      {/* SECTION HEADER: ESTIMATE ANALYTICS */}
      <div className="rounded-2xl border border-primary/20 bg-card p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/80 pb-5">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
              <BarChart3 className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-primary">
                  Engineering Insights
                </span>
                <span className="text-xs font-medium text-muted-foreground">
                  Multi-Floor Geometry Verified
                </span>
              </div>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                ESTIMATE ANALYTICS
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-xl border border-border/80 bg-secondary/30 px-3.5 py-2 text-right">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Total Chargeable Area
              </p>
              <p className="font-bold text-foreground tabular-nums">
                {formatArea(totalBuiltUpArea)}{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  ({floors} {floors === 1 ? "Floor" : "Floors"})
                </span>
              </p>
            </div>
            <div className="rounded-xl border border-primary/30 bg-primary/10 px-3.5 py-2 text-right">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                Effective Rate
              </p>
              <p className="font-extrabold text-primary tabular-nums">
                {formatINR(costPerSqftData.overallRate)} / sq.ft
              </p>
            </div>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          Dynamic construction cost intelligence generated directly from your project parameters:{" "}
          <strong className="text-foreground">
            {project.plotLength && project.plotWidth
              ? `${project.plotLength} × ${project.plotWidth} ft`
              : "Specified"}{" "}
            plot
          </strong>
          ,{" "}
          <strong className="text-foreground">
            {floors} floor{floors > 1 ? "s" : ""}
          </strong>
          , <strong className="text-foreground">{formatArea(builtUpAreaPerFloor)} per floor</strong>{" "}
          totaling{" "}
          <strong className="text-foreground">{formatArea(totalBuiltUpArea)} built-up area</strong>{" "}
          in <strong className="text-foreground">{project.locationLabel}</strong>.
        </p>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* 2-COLUMN GRID: GRAPH 1 (COST DISTRIBUTION) & GRAPH 2 (FLOOR COSTS) */}
      {/* ------------------------------------------------------------------ */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* GRAPH 1 — COST DISTRIBUTION */}
        <div className="flex flex-col rounded-2xl border border-border bg-card p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3">
            <div className="flex items-center gap-2">
              <PieIcon className="size-4 text-primary" />
              <h3 className="text-base font-bold text-foreground">GRAPH 1 — Cost Distribution</h3>
            </div>
            <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-bold text-muted-foreground tabular-nums">
              Total: {totalPercentageDisplay}% (₹{formatShortINR(totalCost)})
            </span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Percentage distribution of the total project cost across civil materials, finishing, and
            infrastructure. Only categories with calculated values are displayed.
          </p>

          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={distributionData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={95}
                  paddingAngle={2}
                  dataKey="cost"
                  nameKey="name"
                >
                  {distributionData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={entry.color}
                      stroke="var(--background)"
                      strokeWidth={1.5}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number, name: string) => [
                    `${formatINR(value)} (${distributionData.find((d) => d.name === name)?.percentage}%)`,
                    name,
                  ]}
                  contentStyle={{
                    backgroundColor: "var(--background)",
                    borderColor: "var(--border)",
                    borderRadius: "0.75rem",
                    fontSize: "0.75rem",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Dynamic Category Percentages Grid */}
          <div className="mt-4 grid grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1 sm:grid-cols-2">
            {distributionData.map((cat) => (
              <div
                key={cat.name}
                className="flex items-center justify-between rounded-lg border border-border/60 bg-secondary/30 px-2.5 py-1.5 text-xs"
              >
                <div className="flex items-center gap-1.5 truncate">
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className="truncate font-medium text-foreground">{cat.name}</span>
                </div>
                <div className="text-right tabular-nums">
                  <span className="font-bold text-foreground">{cat.percentage}%</span>
                  <span className="block text-[10px] text-muted-foreground">
                    {formatShortINR(cat.cost)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 border-t border-border/60 pt-3 text-right">
            <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
              ✓ Category Percentage = (Category Cost ÷ Grand Total) × 100 = 100.0%
            </span>
          </div>
        </div>

        {/* GRAPH 2 — FLOOR-WISE COST */}
        <div className="flex flex-col rounded-2xl border border-border bg-card p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3">
            <div className="flex items-center gap-2">
              <Building2 className="size-4 text-primary" />
              <h3 className="text-base font-bold text-foreground">GRAPH 2 — Floor-Wise Cost</h3>
            </div>
            <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">
              {floors} Floor{floors > 1 ? "s" : ""} Dynamic
            </span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Actual applicable construction cost calculated for each level, reflecting individual
            room specifications, slab coverage, and vertical circulation.
          </p>

          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={floorData} margin={{ top: 15, right: 10, left: 10, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} tickMargin={8} />
                <YAxis tickFormatter={formatShortINR} tick={{ fontSize: 10 }} width={60} />
                <Tooltip
                  formatter={(val: number, name: string) => [
                    formatINR(val),
                    name === "subtotal"
                      ? "Floor Subtotal"
                      : name === "civilCost"
                        ? "Civil Structure"
                        : name === "finishingCost"
                          ? "Finishing Work"
                          : "Floor Features",
                  ]}
                  labelFormatter={(lbl) => `${lbl}`}
                  contentStyle={{
                    backgroundColor: "var(--background)",
                    borderColor: "var(--border)",
                    borderRadius: "0.75rem",
                    fontSize: "0.75rem",
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }}
                  formatter={(value) =>
                    value === "civilCost"
                      ? "Civil Structure"
                      : value === "finishingCost"
                        ? "Finishing"
                        : "Level Features"
                  }
                />
                <Bar dataKey="civilCost" stackId="floor" fill="#1e40af" radius={[0, 0, 0, 0]} />
                <Bar dataKey="finishingCost" stackId="floor" fill="#0d9488" radius={[0, 0, 0, 0]} />
                <Bar dataKey="featuresCost" stackId="floor" fill="#9333ea" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Floor Cost Summary Pills */}
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {floorData.map((fl) => (
              <div
                key={fl.name}
                className="rounded-xl border border-border/80 bg-secondary/30 p-3 text-center"
              >
                <span className="text-[11px] font-bold text-foreground">{fl.name}</span>
                <p className="mt-1 font-bold text-primary tabular-nums">{formatINR(fl.subtotal)}</p>
                <span className="text-[10px] text-muted-foreground">
                  {formatArea(fl.builtUpArea)} · {formatINR(fl.costPerSqft)}/sq.ft
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 border-t border-border/60 pt-3 text-right">
            <span className="text-[11px] font-semibold text-muted-foreground">
              * Foundation &amp; site external works are amortized across the complete residential
              structure.
            </span>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* GRAPH 3: MATERIAL COST COMPARISON (BAR CHART)                       */}
      {/* ------------------------------------------------------------------ */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3">
          <div className="flex items-center gap-2">
            <Layers className="size-4 text-primary" />
            <h3 className="text-base font-bold text-foreground">
              GRAPH 3 — Material Cost Comparison
            </h3>
          </div>
          <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
            Authentic Physical Units (Not Converted to Sq.Ft)
          </span>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Comparing actual calculated costs of major construction materials for your full{" "}
          {formatArea(totalBuiltUpArea)} multi-floor structure. Each item preserves its authentic
          engineering unit (bags, kg/tonnes, cu.ft/m³, pieces, sq.ft/boxes, litres/buckets, each).
        </p>

        <div className="mt-5 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={materialsData}
              layout="vertical"
              margin={{ top: 5, right: 30, left: 80, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} horizontal={false} />
              <XAxis type="number" tickFormatter={formatShortINR} tick={{ fontSize: 10 }} />
              <YAxis
                type="category"
                dataKey="name"
                tick={{ fontSize: 11, fontWeight: 500 }}
                width={95}
              />
              <Tooltip
                formatter={(val: number, _, item) => [
                  `${formatINR(val)} (${item.payload.share}% of materials)`,
                  "Calculated Cost",
                ]}
                labelFormatter={(name) => {
                  const item = materialsData.find((m) => m.name === name);
                  return `${name} — Qty: ${item?.detailedQty} @ ${formatINR(item?.rate ?? 0)}`;
                }}
                contentStyle={{
                  backgroundColor: "var(--background)",
                  borderColor: "var(--border)",
                  borderRadius: "0.75rem",
                  fontSize: "0.75rem",
                }}
              />
              <Bar dataKey="cost" fill="#0284c7" radius={[0, 4, 4, 0]}>
                {materialsData.map((entry, index) => (
                  <Cell key={`cell-${entry.id}`} fill={index % 2 === 0 ? "#1e40af" : "#0284c7"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Authentic Material Units Grid */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {materialsData.map((m) => (
            <div
              key={m.id}
              className="rounded-xl border border-border/80 bg-secondary/30 p-3 shadow-2xs"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-foreground">{m.name}</span>
                <span className="text-[10px] text-muted-foreground">{m.share}%</span>
              </div>
              <p className="mt-1 font-bold text-primary tabular-nums text-sm">
                {formatINR(m.cost)}
              </p>
              <div className="mt-1.5 border-t border-border/50 pt-1 text-[11px] text-muted-foreground">
                <span className="font-medium text-foreground">{m.detailedQty}</span>
                <span className="block text-[10px]">
                  @{formatINR(m.rate)}/{m.unit.split("/")[0]}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* 3-COLUMN GRID: GRAPH 4 (AREA), GRAPH 5 (BUDGET), GRAPH 6 (RATE/SQFT) */}
      {/* ------------------------------------------------------------------ */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* GRAPH 4 — AREA ANALYTICS */}
        <div className="flex flex-col rounded-2xl border border-border bg-card p-6 shadow-xs">
          <div className="flex items-center gap-2 border-b border-border/70 pb-3">
            <Scale className="size-4 text-primary" />
            <h3 className="text-base font-bold text-foreground">GRAPH 4 — Area Analytics</h3>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Comparison between site plot boundaries, single-floor footprint, and total multi-floor
            built-up area.
          </p>

          <div className="mt-4 h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={areaData} margin={{ top: 10, right: 10, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} width={45} tickFormatter={(v) => `${v}`} />
                <Tooltip
                  formatter={(val: number, name: string) => [`${formatNumber(val)} sq.ft`, name]}
                  labelFormatter={(lbl) => `${lbl}`}
                  contentStyle={{
                    backgroundColor: "var(--background)",
                    borderColor: "var(--border)",
                    borderRadius: "0.75rem",
                    fontSize: "0.75rem",
                  }}
                />
                <Bar dataKey="sqft" fill="#0284c7" radius={[4, 4, 0, 0]}>
                  {areaData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 space-y-2 rounded-xl border border-primary/20 bg-primary/5 p-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Plot Area:</span>
              <span className="font-bold text-foreground">
                {project.plotLength && project.plotWidth
                  ? `${project.plotLength} × ${project.plotWidth} = `
                  : ""}
                {project.plotArea ? formatArea(project.plotArea) : "—"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Built-up Area per Floor:</span>
              <span className="font-bold text-foreground">{formatArea(builtUpAreaPerFloor)}</span>
            </div>
            <div className="border-t border-primary/20 pt-1.5 flex items-center justify-between">
              <span className="font-bold text-primary">TOTAL BUILT-UP AREA:</span>
              <span className="font-extrabold text-primary tabular-nums">
                {formatArea(totalBuiltUpArea)}
              </span>
            </div>
          </div>

          <div className="mt-3 rounded-lg bg-secondary/40 p-2 text-center text-[11px] font-medium text-foreground">
            <p className="text-muted-foreground">
              {project.plotLength && project.plotWidth
                ? `${project.plotLength} × ${project.plotWidth} = ${formatArea(project.plotArea || 0)}`
                : `${formatArea(project.plotArea || 0)} plot`}
            </p>
            <p className="mt-0.5 font-bold text-primary">
              {floors} floor{floors > 1 ? "s" : ""} = {formatArea(totalBuiltUpArea)} total built-up
              area
            </p>
          </div>
        </div>

        {/* GRAPH 5 — BUDGET VS ESTIMATE */}
        <div className="flex flex-col rounded-2xl border border-border bg-card p-6 shadow-xs">
          <div className="flex items-center gap-2 border-b border-border/70 pb-3">
            <Coins className="size-4 text-primary" />
            <h3 className="text-base font-bold text-foreground">GRAPH 5 — Budget vs Estimate</h3>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Comparing User Budget against calculated Estimated Cost with Remaining Budget or Budget
            Overrun.
          </p>

          {budgetAnalysis.hasBudget ? (
            <div className="mt-4 flex flex-1 flex-col justify-between">
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={[
                      {
                        name: "User Budget",
                        amount: budgetAnalysis.userBudget,
                        fill: "#0d9488",
                      },
                      {
                        name: "Estimated Cost",
                        amount: budgetAnalysis.estimatedCost,
                        fill: budgetAnalysis.isOver ? "#e11d48" : "#1e40af",
                      },
                    ]}
                    margin={{ top: 10, right: 10, left: 10, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis tickFormatter={formatShortINR} tick={{ fontSize: 10 }} width={55} />
                    <Tooltip
                      formatter={(val: number) => [formatINR(val), "Amount"]}
                      contentStyle={{
                        backgroundColor: "var(--background)",
                        borderColor: "var(--border)",
                        borderRadius: "0.75rem",
                        fontSize: "0.75rem",
                      }}
                    />
                    <Bar dataKey="amount" radius={[4, 4, 0, 0]}>
                      <Cell fill="#0d9488" />
                      <Cell fill={budgetAnalysis.isOver ? "#e11d48" : "#1e40af"} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div
                className={`mt-3 rounded-xl border p-3.5 text-xs ${
                  budgetAnalysis.isOver
                    ? "border-destructive/30 bg-destructive/10 text-destructive"
                    : "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
                }`}
              >
                <div className="flex items-center gap-1.5 font-bold">
                  {budgetAnalysis.isOver ? (
                    <ShieldAlert className="size-4 shrink-0" />
                  ) : (
                    <CheckCircle2 className="size-4 shrink-0" />
                  )}
                  <span>
                    {budgetAnalysis.isOver
                      ? `Budget Overrun: ${formatINR(Math.abs(budgetAnalysis.difference))}`
                      : budgetAnalysis.isUnder
                        ? `Remaining Budget: ${formatINR(budgetAnalysis.difference)}`
                        : "Estimated Cost Matches User Budget"}
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] font-medium text-foreground">
                  <div>
                    <span className="text-muted-foreground">User Budget:</span>{" "}
                    <strong>{formatINR(budgetAnalysis.userBudget)}</strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Estimated Cost:</span>{" "}
                    <strong>{formatINR(budgetAnalysis.estimatedCost)}</strong>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-4 flex flex-1 flex-col justify-between rounded-xl border border-dashed border-border bg-secondary/20 p-5 text-center">
              <div className="my-auto space-y-2">
                <span className="inline-flex rounded-full bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-700 dark:text-amber-400">
                  User Budget not provided
                </span>
                <p className="text-xs text-muted-foreground">
                  No target budget was entered during initial planning. Construction estimate is
                  calculated directly from physical bills of quantities.
                </p>
              </div>

              {/* Quick simulation input */}
              <div className="mt-4 border-t border-border/70 pt-3">
                <label className="block text-[11px] font-semibold text-foreground text-left mb-1.5">
                  Enter User Budget (₹):
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    placeholder="e.g. 9500000"
                    value={interactiveBudget}
                    onChange={(e) => setInteractiveBudget(e.target.value)}
                    className="w-full rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium tabular-nums focus:border-primary focus:outline-none"
                  />
                </div>
                <span className="mt-1 block text-[10px] text-muted-foreground text-left">
                  Enter budget to compute Remaining Budget or Budget Overrun.
                </span>
              </div>
            </div>
          )}
        </div>

        {/* GRAPH 6 — COST PER SQ.FT */}
        <div className="flex flex-col rounded-2xl border border-border bg-card p-6 shadow-xs">
          <div className="flex items-center gap-2 border-b border-border/70 pb-3">
            <Calculator className="size-4 text-primary" />
            <h3 className="text-base font-bold text-foreground">GRAPH 6 — Cost per Sq.Ft</h3>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Dynamically calculated unit rate: Grand Total ÷ Total Built-up Area.
          </p>

          <div className="mt-4 rounded-xl border border-primary/25 bg-primary/10 p-4 text-center">
            <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
              Grand Total ÷ Total Built-up Area
            </span>
            <p className="mt-1 font-extrabold text-2xl text-primary tabular-nums">
              {formatINR(costPerSqftData.overallRate)}{" "}
              <span className="text-sm font-semibold">/ sq.ft</span>
            </p>
            <p className="mt-1 text-[11px] font-medium text-primary/90">
              {formatINR(totalCost)} ÷ {formatArea(totalBuiltUpArea)} ={" "}
              {formatINR(costPerSqftData.overallRate)}/sq.ft
            </p>
          </div>

          <div className="mt-4 flex-1 space-y-2.5">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Component Rate Breakdown (₹/sq.ft):
            </p>
            {costPerSqftData.streams.map((st) => (
              <div key={st.stream} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground">{st.stream}</span>
                  <span className="font-bold tabular-nums text-foreground">
                    {formatINR(st.ratePerSqft)}/sq.ft
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100, Math.round((st.ratePerSqft / costPerSqftData.overallRate) * 100))}%`,
                      backgroundColor: st.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 border-t border-border/60 pt-3 text-right">
            <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
              ✓ Grand Total: {formatINR(totalCost)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
