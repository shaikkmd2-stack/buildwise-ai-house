import React, { useState } from "react";
import {
  FileText,
  Printer,
  Download,
  Share2,
  Check,
  Copy,
  Table,
  Layers,
  Sparkles,
} from "lucide-react";
import { formatArea, formatINR, formatNumber } from "@/lib/estimation/calculator";
import type { DetailedResult } from "@/lib/estimation/detailed";

export function ReportsModule({ result }: { result: DetailedResult }) {
  const [copied, setCopied] = useState(false);

  const handlePrint = () => {
    window.print();
  };

  const handleCopySummary = () => {
    const summaryText = `BUILDWISE AI - Preliminary House Construction Estimate
--------------------------------------------------
Project: ${result.project.qualityLabel} Residence (${result.floors} Floors)
Location: ${result.project.locationLabel}
Plot Area: ${result.project.plotArea ? formatArea(result.project.plotArea) : "—"}
Built-up / Floor: ${formatArea(result.builtUpAreaPerFloor)}
Total Built-up Area: ${formatArea(result.totalBuiltUpArea)}
Grand Total Estimate: ${formatINR(result.totalCost)}
Unit Rate: ${formatINR(result.effectiveCostPerSqft)} / sq.ft

Floor Breakdown:
${result.floorBreakdown.map((f) => `- ${f.name} (${formatArea(f.builtUpArea)}): ${formatINR(f.subtotal)}`).join("\n")}

Generated via BUILDWISE AI Construction Platform.
`;
    navigator.clipboard.writeText(summaryText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <section className="rounded-2xl border border-border bg-card p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-xl bg-secondary text-primary">
            <FileText className="size-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Documentation &amp; Sharing
            </span>
            <h3 className="text-lg font-bold text-foreground">Construction Estimate Reports</h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-secondary"
          >
            {copied ? (
              <>
                <Check className="size-3.5 text-emerald-600" />
                Copied
              </>
            ) : (
              <>
                <Copy className="size-3.5" />
                Copy Summary
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground shadow-xs transition-colors hover:bg-primary/90"
          >
            <Printer className="size-3.5" />
            Print / Save as PDF
          </button>
        </div>
      </div>

      <p className="mt-3 text-xs text-muted-foreground">
        Export a client-ready Bill of Quantities (BOQ) statement including material volumes,
        supplier benchmarks, multi-floor allocations, and statutory buffers.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-border/80 bg-secondary/20 p-3.5 text-xs">
          <span className="font-semibold text-foreground">Project Valuation:</span>
          <p className="mt-1 text-base font-bold text-primary tabular-nums">
            {formatINR(result.totalCost)}
          </p>
          <span className="text-[10px] text-muted-foreground">
            Includes civil, finishes, MEP &amp; contingency
          </span>
        </div>

        <div className="rounded-xl border border-border/80 bg-secondary/20 p-3.5 text-xs">
          <span className="font-semibold text-foreground">Rate Intensity:</span>
          <p className="mt-1 text-base font-bold text-foreground tabular-nums">
            {formatINR(result.effectiveCostPerSqft)} / sq.ft
          </p>
          <span className="text-[10px] text-muted-foreground">
            Strictly normalized for {formatArea(result.totalBuiltUpArea)}
          </span>
        </div>

        <div className="rounded-xl border border-border/80 bg-secondary/20 p-3.5 text-xs">
          <span className="font-semibold text-foreground">Audit Trail:</span>
          <p className="mt-1 text-base font-bold text-foreground tabular-nums">
            {result.audit.length} Equations Verified
          </p>
          <span className="text-[10px] text-muted-foreground">
            Complete quantity-rate calculation lineage
          </span>
        </div>
      </div>
    </section>
  );
}
