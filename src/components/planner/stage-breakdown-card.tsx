import { useState } from "react";
import {
  ChevronDown,
  Hammer,
  Layers,
  ShieldCheck,
  Zap,
  Droplets,
  Paintbrush,
  Building2,
  Grid3X3,
} from "lucide-react";
import { formatINR } from "@/lib/estimation/calculator";

interface Stage {
  id: string;
  name: string;
  sharePercent: number;
  icon: typeof Hammer;
  scope: string;
  keyDeliverables: string[];
}

const CONSTRUCTION_STAGES: Stage[] = [
  {
    id: "foundation",
    name: "Foundation & Earthwork",
    sharePercent: 14,
    icon: Layers,
    scope:
      "Site excavation, footing trenches, PCC bed, isolated/raft footings, plinth beam casting, and anti-termite soil treatment.",
    keyDeliverables: [
      "Soil compaction & PCC",
      "RCC Footings & Starter Columns",
      "Plinth Beam & Damp Proof Course (DPC)",
    ],
  },
  {
    id: "structure",
    name: "RCC Superstructure",
    sharePercent: 30,
    icon: Building2,
    scope:
      "Column casting, beam reinforcement, shuttering, and slab casting across all floors up to terrace level.",
    keyDeliverables: [
      "TMT Fe550D Steel Reinforcement",
      "M20/M25 Ready-mix / Machine-mix Concrete",
      "Floor & Roof Slab Casting",
    ],
  },
  {
    id: "brickwork",
    name: "Brickwork & Masonry",
    sharePercent: 15,
    icon: Grid3X3,
    scope:
      "External 9″ and internal 4.5″ perimeter walling using red clay bricks or AAC blocks with lintels and chajjas.",
    keyDeliverables: [
      "External & Internal Masonry",
      "RCC Door/Window Lintels",
      "Sill bands & seismic tie beams",
    ],
  },
  {
    id: "plastering",
    name: "Plastering & Curing",
    sharePercent: 9,
    icon: Hammer,
    scope:
      "Internal smooth sponge-finished plastering and external double-coat waterproof sand-faced cement plaster.",
    keyDeliverables: [
      "Internal smooth plaster (12mm)",
      "External weather plaster (20mm)",
      "Chicken mesh joint reinforcement",
    ],
  },
  {
    id: "flooring",
    name: "Flooring & Tiling",
    sharePercent: 11,
    icon: ShieldCheck,
    scope:
      "Vitrified tiles or granite flooring across living, bed, kitchen, with anti-skid bathroom tiles and dado up to 7ft.",
    keyDeliverables: [
      "Vitrified tile / Granite flooring",
      "Toilet ceramic wall dadoing",
      "Skirting & threshold stones",
    ],
  },
  {
    id: "electrical",
    name: "Electrical & Conduiting",
    sharePercent: 8,
    icon: Zap,
    scope:
      "Concealed PVC conduit laying in slabs & walls, FR copper wiring, modular switch plates, distribution boards and earthing.",
    keyDeliverables: [
      "Concealed wiring & conduits",
      "Modular switches & MCBs",
      "Copper plate earth pits",
    ],
  },
  {
    id: "plumbing",
    name: "Plumbing & Sanitation",
    sharePercent: 6,
    icon: Droplets,
    scope:
      "CPVC water supply pipelines, PVC drainage & soil lines, sanitaryware installation, overhead tank connection.",
    keyDeliverables: [
      "CPVC hot & cold lines",
      "SWR drainage stacks",
      "EWC & basin sanitary fixtures",
    ],
  },
  {
    id: "painting",
    name: "Painting & Elevation",
    sharePercent: 7,
    icon: Paintbrush,
    scope:
      "Wall putty application, 1 coat primer, 2 coats premium interior emulsion, and weatherproof exterior acrylic paint.",
    keyDeliverables: [
      "2 coats interior wall putty",
      "Premium interior acrylic emulsion",
      "Exterior weatherproof anti-fungal coat",
    ],
  },
];

interface StageBreakdownCardProps {
  totalEstimatedCost?: number | null;
}

export function StageBreakdownCard({ totalEstimatedCost }: StageBreakdownCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [activeStageId, setActiveStageId] = useState<string>("foundation");

  const activeStage =
    CONSTRUCTION_STAGES.find((s) => s.id === activeStageId) || CONSTRUCTION_STAGES[0];

  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex size-7 items-center justify-center rounded-md bg-primary/10 text-primary">
            <Building2 className="size-4" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-foreground">Engineered Stage Breakdown</h4>
            <p className="text-xs text-muted-foreground">
              Structural milestones &amp; cost layer allocation
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold text-primary transition-colors hover:bg-secondary"
        >
          <span>{expanded ? "Collapse" : "Explore Stages"}</span>
          <ChevronDown
            className={`size-3.5 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
          />
        </button>
      </div>

      {/* Progress stack */}
      <div className="mt-4">
        <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-secondary">
          {CONSTRUCTION_STAGES.map((st) => (
            <div
              key={st.id}
              title={`${st.name}: ${st.sharePercent}%`}
              onClick={() => {
                setActiveStageId(st.id);
                setExpanded(true);
              }}
              style={{ width: `${st.sharePercent}%` }}
              className={`h-full cursor-pointer border-r border-background transition-opacity hover:opacity-80 ${
                activeStageId === st.id ? "bg-primary" : "bg-primary/50"
              }`}
            />
          ))}
        </div>
        <div className="mt-1.5 flex justify-between text-[11px] text-muted-foreground">
          <span>Foundation (14%)</span>
          <span>Structure (30%)</span>
          <span>Finishes (27%)</span>
          <span>MEP (14%)</span>
        </div>
      </div>

      {/* Expandable detailed drawer */}
      {expanded && (
        <div className="mt-4 border-t border-border/70 pt-4">
          {/* Stage pills */}
          <div className="flex gap-1.5 overflow-x-auto pb-2">
            {CONSTRUCTION_STAGES.map((stage) => {
              const Icon = stage.icon;
              const isSelected = stage.id === activeStageId;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => setActiveStageId(stage.id)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    isSelected
                      ? "bg-navy text-navy-foreground shadow-xs font-semibold"
                      : "bg-secondary text-foreground hover:bg-secondary/80"
                  }`}
                >
                  <Icon className="size-3.5" />
                  <span>{stage.name}</span>
                  <span className="text-[10px] opacity-75 font-mono">{stage.sharePercent}%</span>
                </button>
              );
            })}
          </div>

          {/* Active Stage Details */}
          <div className="mt-3 rounded-lg border border-border/80 bg-secondary/30 p-3.5 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-foreground">
                <activeStage.icon className="size-4 text-primary" />
                <span className="text-sm font-bold">{activeStage.name}</span>
              </div>
              <div className="font-mono text-xs font-bold text-primary">
                {activeStage.sharePercent}% of total cost
                {totalEstimatedCost && totalEstimatedCost > 0 && (
                  <span className="ml-1.5 text-foreground font-semibold">
                    (≈{" "}
                    {formatINR(Math.round((totalEstimatedCost * activeStage.sharePercent) / 100))})
                  </span>
                )}
              </div>
            </div>

            <p className="mt-2 text-muted-foreground leading-relaxed">{activeStage.scope}</p>

            <div className="mt-2.5 pt-2 border-t border-border/60">
              <span className="font-semibold text-foreground">Key Technical Deliverables:</span>
              <ul className="mt-1 grid gap-1 sm:grid-cols-3">
                {activeStage.keyDeliverables.map((item, i) => (
                  <li key={i} className="flex items-center gap-1.5 text-muted-foreground">
                    <span className="size-1.5 rounded-full bg-accent" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
