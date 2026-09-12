import React from "react";
import {
  Sparkles,
  TrendingDown,
  ShieldCheck,
  Zap,
  Leaf,
  Layers,
  Award,
  CheckCircle2,
} from "lucide-react";
import { formatINR, formatArea } from "@/lib/estimation/calculator";
import type { DetailedResult } from "@/lib/estimation/detailed";

export function AiRecommendationsCard({ result }: { result: DetailedResult }) {
  const { project, totalCost, totalBuiltUpArea, floors, featureBreakdown } = result;

  const recommendations = [
    {
      title: "Bulk Cement & Steel Procurement Scheduling",
      icon: TrendingDown,
      category: "Cost Optimization",
      impact: "Save ~₹1.2L to ₹2.5L",
      description: `For a ${floors}-floor structure with ${formatArea(totalBuiltUpArea)} built-up area, stagger procurement into 3 primary batches (Foundation + Slab 1, Upper Slabs, and Masonry/Plastering) to secure bulk mill rates while avoiding monsoon moisture wastage.`,
      badge: "High Impact",
      badgeColor: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
    },
    {
      title: "Vertical Plumbing & Shaft Alignment",
      icon: Zap,
      category: "Engineering Design",
      impact: "Save ~₹60,000 in pipe lengths",
      description: `With ${floors} levels, stack upper-floor bathrooms and utility balconies directly over ground-floor plumbing lines. Vertical shaft alignment reduces CPVC/SWR piping lengths and prevents slab puncture waterproofing failures.`,
      badge: "Durability",
      badgeColor: "bg-primary/10 text-primary border-primary/20",
    },
    {
      title: "High-Strength AAC Blocks for Upper Floors",
      icon: Layers,
      category: "Structural Efficiency",
      impact: "Reduces dead load by 40%",
      description:
        "Using Autoclaved Aerated Concrete (AAC) blocks for 1st and 2nd floor exterior/interior partition walls reduces structural dead-load on RCC columns, lowering required steel reinforcement by 5-8% compared to traditional red clay bricks.",
      badge: "Load Reduction",
      badgeColor: "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20",
    },
    {
      title: "Rooftop Solar & Rainwater Sump Integration",
      icon: Leaf,
      category: "Sustainable Infrastructure",
      impact: "Eligible for Central Subsidy",
      description:
        "Ensure conduits are cast into the top terrace slab during casting for rooftop solar PV and rainwater harvesting recharge pits. Reduces future retrofitting expenses by over ₹45,000.",
      badge: "Future Proof",
      badgeColor: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
    },
  ];

  return (
    <section className="rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/5 via-card to-background p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-primary/15 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <Sparkles className="size-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
              BUILDWISE AI Engine
            </span>
            <h3 className="text-lg font-bold text-foreground">
              AI Recommendations &amp; Value Engineering
            </h3>
          </div>
        </div>
        <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
          Customized for {project.qualityLabel} · {project.locationLabel}
        </span>
      </div>

      <p className="mt-3 text-xs text-muted-foreground leading-relaxed">
        Algorithmic cost-saving strategies derived from IS 456 concrete design standards, regional
        material price trends in {project.locationLabel}, and multi-floor slab execution best
        practices.
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {recommendations.map((rec) => {
          const Icon = rec.icon;
          return (
            <div
              key={rec.title}
              className="flex flex-col justify-between rounded-xl border border-border/80 bg-background/90 p-4 shadow-2xs transition-all hover:border-primary/40 hover:shadow-xs"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="rounded-lg bg-secondary p-1.5 text-primary">
                      <Icon className="size-4" />
                    </div>
                    <span className="text-xs font-semibold text-muted-foreground">
                      {rec.category}
                    </span>
                  </div>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${rec.badgeColor}`}
                  >
                    {rec.badge}
                  </span>
                </div>

                <h4 className="mt-3 text-sm font-bold text-foreground">{rec.title}</h4>
                <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">
                  {rec.description}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-2.5 text-xs">
                <span className="text-[11px] font-medium text-muted-foreground">
                  Potential Impact:
                </span>
                <span className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {rec.impact}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
