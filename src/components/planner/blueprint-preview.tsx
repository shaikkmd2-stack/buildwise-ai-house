import { useState } from "react";
import {
  Compass,
  Layers,
  Maximize2,
  Box,
  Building,
  BedDouble,
  Bath,
  Car,
  CheckCircle2,
  MapPin,
  Sparkles,
} from "lucide-react";
import { formatArea, formatINR } from "@/lib/estimation/calculator";
import { getLocation } from "@/lib/estimation/materials";
import type { HousePlanValues } from "@/lib/estimation/house-plan";

interface BlueprintPreviewProps {
  plotLength: string;
  plotWidth: string;
  plotArea: number | null;
  builtUpArea: string;
  quality: string;
  targetBudget: string;
  locationId: string;
  plan: HousePlanValues;
}

export function BlueprintPreview({
  plotLength,
  plotWidth,
  plotArea,
  builtUpArea,
  quality,
  targetBudget,
  locationId,
  plan,
}: BlueprintPreviewProps) {
  const [viewMode, setViewMode] = useState<"elevation" | "isometric">("elevation");

  const floorCount = Math.max(1, Math.min(6, Number(plan.floors) || 1));
  const bedrooms = Number(plan.rooms.bedrooms) || 0;
  const bathrooms = Number(plan.rooms.bathrooms) || 0;
  const kitchens = Number(plan.rooms.kitchens) || 0;
  const livingRooms = Number(plan.rooms.livingRooms) || 0;
  const parkingSpaces = Number(plan.parkingSpaces) || 0;
  const hasBalcony = (Number(plan.rooms.balconies) || 0) > 0;
  const hasLift = plan.lift === "yes";
  const hasCompoundWall = plan.features.includes("compoundWall");
  const hasWaterTank = plan.features.includes("waterTank");
  const hasSolar = plan.features.includes("solarSystem");

  const locationData = getLocation(locationId);

  // Format room summary text e.g. "3 BHK · 2 Baths"
  const bhkText = bedrooms > 0 ? `${bedrooms} BHK` : "House Plan";

  return (
    <div className="overflow-hidden rounded-2xl border border-navy/20 bg-card shadow-md">
      {/* Header with Architectural Branding */}
      <div className="flex items-center justify-between border-b border-border/80 bg-navy px-4 py-3 text-navy-foreground">
        <div className="flex items-center gap-2">
          <div className="flex size-7 items-center justify-center rounded-md bg-accent/20 text-accent ring-1 ring-accent/30">
            <Layers className="size-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Architectural House Preview
            </h3>
            <p className="text-[10px] text-navy-foreground/70">
              Live Structural Blueprint &amp; 3D Model
            </p>
          </div>
        </div>

        {/* View Toggle */}
        <div className="flex rounded-md bg-black/30 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setViewMode("elevation")}
            className={`flex items-center gap-1 rounded px-2 py-1 text-[11px] font-semibold transition-all ${
              viewMode === "elevation"
                ? "bg-accent text-navy shadow-xs font-bold"
                : "text-navy-foreground/70 hover:text-white"
            }`}
          >
            <Building className="size-3" />
            2D Elevation
          </button>
          <button
            type="button"
            onClick={() => setViewMode("isometric")}
            className={`flex items-center gap-1 rounded px-2 py-1 text-[11px] font-semibold transition-all ${
              viewMode === "isometric"
                ? "bg-accent text-navy shadow-xs font-bold"
                : "text-navy-foreground/70 hover:text-white"
            }`}
          >
            <Box className="size-3" />
            3D Wireframe
          </button>
        </div>
      </div>

      {/* Blueprint Canvas Stage */}
      <div className="relative min-h-[260px] bg-[#0c1829] p-4 text-white">
        {/* Technical Blueprint Grid Background */}
        <div
          className="absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(56, 189, 248, 0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(56, 189, 248, 0.25) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />

        {/* Blueprint Stamp & Technical Data */}
        <div className="relative z-10 flex items-start justify-between text-[10px] font-mono text-cyan-300/80">
          <div className="space-y-0.5">
            <span className="inline-block rounded bg-cyan-950/70 px-1.5 py-0.5 text-[9px] font-bold tracking-widest text-cyan-200 border border-cyan-500/30">
              {viewMode === "elevation" ? "PROJECT ELEVATION A-1" : "3D ISOMETRIC MODEL"}
            </span>
            <div className="text-[10px] text-cyan-400/90">
              FLOORS: {floorCount} ({floorCount === 1 ? "GROUND" : `G+${floorCount - 1}`})
            </div>
            {plan.facing && (
              <div className="text-cyan-400/70">FACING: {plan.facing.toUpperCase()}</div>
            )}
          </div>

          <div className="text-right space-y-0.5">
            <div className="text-[10px] text-cyan-300">SCALE: 1:100</div>
            <div className="text-[9px] text-cyan-400/60 font-sans">
              DIM: {plotLength || "--"}′ × {plotWidth || "--"}′
            </div>
          </div>
        </div>

        {/* Visual Drawing Engine */}
        <div className="relative z-10 my-3 flex h-48 items-center justify-center">
          {viewMode === "elevation" ? (
            /* 2D Architectural Blueprint Elevation */
            <svg
              className="h-full w-full max-w-[280px] drop-shadow-[0_0_12px_rgba(56,189,248,0.3)]"
              viewBox="0 0 240 180"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Ground & Foundation line */}
              <line
                x1="20"
                y1="162"
                x2="220"
                y2="162"
                stroke="#38bdf8"
                strokeWidth="2"
                strokeDasharray="4 2"
              />
              <rect
                x="35"
                y="152"
                width="170"
                height="10"
                fill="#0f2b48"
                stroke="#38bdf8"
                strokeWidth="1.5"
              />
              <text
                x="120"
                y="159"
                fill="#7dd3fc"
                fontSize="6"
                fontFamily="monospace"
                textAnchor="middle"
              >
                PLINTH FOUNDATION BEAM
              </text>

              {/* Dynamic Floors */}
              {Array.from({ length: floorCount }).map((_, idx) => {
                const floorHeight = Math.min(36, 100 / floorCount);
                const yPos = 152 - (idx + 1) * floorHeight;
                const isTop = idx === floorCount - 1;

                return (
                  <g key={idx}>
                    {/* Main Floor Box */}
                    <rect
                      x="45"
                      y={yPos}
                      width="150"
                      height={floorHeight}
                      fill="#0f2744"
                      fillOpacity="0.75"
                      stroke="#38bdf8"
                      strokeWidth="1.5"
                    />

                    {/* Floor Slab Divider */}
                    <line x1="42" y1={yPos} x2="198" y2={yPos} stroke="#38bdf8" strokeWidth="1.5" />

                    {/* Windows & Doors on Floor */}
                    {idx === 0 ? (
                      /* Ground Floor: Main Door & Windows */
                      <>
                        {/* Door */}
                        <rect
                          x="108"
                          y={yPos + floorHeight - 24}
                          width="24"
                          height="24"
                          fill="#0369a1"
                          stroke="#38bdf8"
                          strokeWidth="1.2"
                        />
                        <line
                          x1="120"
                          y1={yPos + floorHeight - 24}
                          x2="120"
                          y2={yPos + floorHeight}
                          stroke="#7dd3fc"
                          strokeWidth="1"
                        />
                        <circle cx="118" cy={yPos + floorHeight - 12} r="1" fill="#facc15" />
                        {/* Window left */}
                        <rect
                          x="58"
                          y={yPos + 8}
                          width="26"
                          height="18"
                          fill="#0c4a6e"
                          stroke="#38bdf8"
                          strokeWidth="1"
                        />
                        <line
                          x1="71"
                          y1={yPos + 8}
                          x2="71"
                          y2={yPos + 26}
                          stroke="#38bdf8"
                          strokeWidth="0.8"
                        />
                        <line
                          x1="58"
                          y1={yPos + 17}
                          x2="84"
                          y2={yPos + 17}
                          stroke="#38bdf8"
                          strokeWidth="0.8"
                        />
                        {/* Window right */}
                        <rect
                          x="156"
                          y={yPos + 8}
                          width="26"
                          height="18"
                          fill="#0c4a6e"
                          stroke="#38bdf8"
                          strokeWidth="1"
                        />
                        <line
                          x1="169"
                          y1={yPos + 8}
                          x2="169"
                          y2={yPos + 26}
                          stroke="#38bdf8"
                          strokeWidth="0.8"
                        />
                        <line
                          x1="156"
                          y1={yPos + 17}
                          x2="182"
                          y2={yPos + 17}
                          stroke="#38bdf8"
                          strokeWidth="0.8"
                        />
                      </>
                    ) : (
                      /* Upper Floors: Balcony and Windows */
                      <>
                        {/* Balcony / Window */}
                        {hasBalcony && (
                          <g>
                            <rect
                              x="42"
                              y={yPos + floorHeight - 16}
                              width="36"
                              height="16"
                              fill="#082f49"
                              stroke="#38bdf8"
                              strokeWidth="1"
                            />
                            {/* Railings */}
                            <line
                              x1="42"
                              y1={yPos + floorHeight - 10}
                              x2="78"
                              y2={yPos + floorHeight - 10}
                              stroke="#38bdf8"
                              strokeWidth="0.8"
                            />
                            <line
                              x1="50"
                              y1={yPos + floorHeight - 16}
                              x2="50"
                              y2={yPos + floorHeight}
                              stroke="#38bdf8"
                              strokeWidth="0.6"
                            />
                            <line
                              x1="60"
                              y1={yPos + floorHeight - 16}
                              x2="60"
                              y2={yPos + floorHeight}
                              stroke="#38bdf8"
                              strokeWidth="0.6"
                            />
                            <line
                              x1="70"
                              y1={yPos + floorHeight - 16}
                              x2="70"
                              y2={yPos + floorHeight}
                              stroke="#38bdf8"
                              strokeWidth="0.6"
                            />
                          </g>
                        )}
                        <rect
                          x="100"
                          y={yPos + 6}
                          width="40"
                          height="20"
                          fill="#0c4a6e"
                          stroke="#38bdf8"
                          strokeWidth="1"
                        />
                        <line
                          x1="120"
                          y1={yPos + 6}
                          x2="120"
                          y2={yPos + 26}
                          stroke="#38bdf8"
                          strokeWidth="0.8"
                        />
                        <line
                          x1="100"
                          y1={yPos + 16}
                          x2="140"
                          y2={yPos + 16}
                          stroke="#38bdf8"
                          strokeWidth="0.8"
                        />
                      </>
                    )}

                    {/* Floor Label Tag */}
                    <text
                      x="40"
                      y={yPos + floorHeight / 2 + 3}
                      fill="#38bdf8"
                      fontSize="6"
                      fontFamily="monospace"
                      textAnchor="end"
                    >
                      {idx === 0 ? "GROUND" : `LVL ${idx + 1}`}
                    </text>
                  </g>
                );
              })}

              {/* Parapet & Terrace Roof */}
              {(() => {
                const floorHeight = Math.min(36, 100 / floorCount);
                const roofY = 152 - floorCount * floorHeight;
                return (
                  <g>
                    {/* Parapet wall */}
                    <rect
                      x="43"
                      y={roofY - 8}
                      width="154"
                      height="8"
                      fill="#0f2744"
                      stroke="#38bdf8"
                      strokeWidth="1.2"
                    />
                    {hasWaterTank && (
                      <g>
                        <rect
                          x="150"
                          y={roofY - 22}
                          width="22"
                          height="14"
                          rx="2"
                          fill="#0284c7"
                          stroke="#38bdf8"
                          strokeWidth="1"
                        />
                        <text
                          x="161"
                          y={roofY - 13}
                          fill="#ffffff"
                          fontSize="5"
                          textAnchor="middle"
                          fontFamily="monospace"
                        >
                          TANK
                        </text>
                      </g>
                    )}
                    {hasSolar && (
                      <g>
                        <line
                          x1="70"
                          y1={roofY - 14}
                          x2="110"
                          y2={roofY - 8}
                          stroke="#facc15"
                          strokeWidth="2.5"
                        />
                        <line
                          x1="75"
                          y1={roofY - 8}
                          x2="75"
                          y2={roofY - 13}
                          stroke="#facc15"
                          strokeWidth="0.8"
                        />
                        <line
                          x1="105"
                          y1={roofY - 8}
                          x2="105"
                          y2={roofY - 9}
                          stroke="#facc15"
                          strokeWidth="0.8"
                        />
                      </g>
                    )}
                    {hasLift && (
                      <g>
                        <rect
                          x="116"
                          y={roofY - 18}
                          width="24"
                          height="18"
                          fill="#1e293b"
                          stroke="#38bdf8"
                          strokeWidth="1"
                          strokeDasharray="2 1"
                        />
                        <text
                          x="128"
                          y={roofY - 7}
                          fill="#38bdf8"
                          fontSize="5"
                          textAnchor="middle"
                          fontFamily="monospace"
                        >
                          LIFT M/C
                        </text>
                      </g>
                    )}
                  </g>
                );
              })()}

              {/* Compound wall indicator */}
              {hasCompoundWall && (
                <g>
                  <rect
                    x="24"
                    y="142"
                    width="12"
                    height="20"
                    fill="#0f2b48"
                    stroke="#38bdf8"
                    strokeWidth="1"
                  />
                  <rect
                    x="204"
                    y="142"
                    width="12"
                    height="20"
                    fill="#0f2b48"
                    stroke="#38bdf8"
                    strokeWidth="1"
                  />
                  <line
                    x1="24"
                    y1="144"
                    x2="36"
                    y2="144"
                    stroke="#7dd3fc"
                    strokeWidth="0.6"
                    strokeDasharray="1 1"
                  />
                  <line
                    x1="204"
                    y1="144"
                    x2="216"
                    y2="144"
                    stroke="#7dd3fc"
                    strokeWidth="0.6"
                    strokeDasharray="1 1"
                  />
                </g>
              )}

              {/* Dimension measurement line */}
              <line x1="45" y1="172" x2="195" y2="172" stroke="#7dd3fc" strokeWidth="1" />
              <line x1="45" y1="168" x2="45" y2="176" stroke="#7dd3fc" strokeWidth="1" />
              <line x1="195" y1="168" x2="195" y2="176" stroke="#7dd3fc" strokeWidth="1" />
              <text
                x="120"
                y="178"
                fill="#38bdf8"
                fontSize="7"
                fontFamily="monospace"
                textAnchor="middle"
              >
                SPAN: {plotWidth || "30"} FT
              </text>
            </svg>
          ) : (
            /* 3D Isometric Architectural Wireframe Mode */
            <svg
              className="h-full w-full max-w-[280px] drop-shadow-[0_0_14px_rgba(56,189,248,0.35)]"
              viewBox="0 0 240 180"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Isometric Base Grid */}
              <polygon
                points="120,165 210,125 120,85 30,125"
                fill="#07182c"
                stroke="#0284c7"
                strokeWidth="1.2"
                strokeDasharray="4 2"
              />

              {/* Plinth Base Block */}
              <polygon
                points="120,158 200,122 120,86 40,122"
                fill="#0f2e4e"
                stroke="#38bdf8"
                strokeWidth="1.2"
              />
              <polygon
                points="40,122 120,158 120,164 40,128"
                fill="#0a223b"
                stroke="#38bdf8"
                strokeWidth="1"
              />
              <polygon
                points="120,158 200,122 200,128 120,164"
                fill="#06182a"
                stroke="#38bdf8"
                strokeWidth="1"
              />

              {/* Floor 1 Isometric Volume */}
              <polygon
                points="55,110 120,140 120,105 55,75"
                fill="#0e3a64"
                fillOpacity="0.8"
                stroke="#38bdf8"
                strokeWidth="1.4"
              />
              <polygon
                points="120,140 185,110 185,75 120,105"
                fill="#0b2c4c"
                fillOpacity="0.8"
                stroke="#38bdf8"
                strokeWidth="1.4"
              />
              <polygon
                points="55,75 120,105 185,75 120,45"
                fill="#12477b"
                fillOpacity="0.8"
                stroke="#38bdf8"
                strokeWidth="1.4"
              />

              {/* Doors and Windows Wireframe on Left Face */}
              <polygon
                points="80,122 105,133 105,108 80,97"
                fill="#0284c7"
                stroke="#7dd3fc"
                strokeWidth="1"
              />
              <polygon
                points="60,95 72,101 72,83 60,77"
                fill="#075985"
                stroke="#38bdf8"
                strokeWidth="0.8"
              />

              {/* Floor 2 (if floors >= 2) */}
              {floorCount >= 2 && (
                <g>
                  {/* Upper Volume slightly recessed */}
                  <polygon
                    points="65,70 120,95 120,65 65,40"
                    fill="#0284c7"
                    fillOpacity="0.7"
                    stroke="#38bdf8"
                    strokeWidth="1.4"
                  />
                  <polygon
                    points="120,95 175,70 175,40 120,65"
                    fill="#0369a1"
                    fillOpacity="0.7"
                    stroke="#38bdf8"
                    strokeWidth="1.4"
                  />
                  <polygon
                    points="65,40 120,65 175,40 120,15"
                    fill="#38bdf8"
                    fillOpacity="0.4"
                    stroke="#38bdf8"
                    strokeWidth="1.4"
                  />

                  {/* Upper Windows */}
                  <polygon
                    points="75,55 95,64 95,49 75,40"
                    fill="#075985"
                    stroke="#bae6fd"
                    strokeWidth="0.8"
                  />
                  <polygon
                    points="135,76 160,65 160,50 135,61"
                    fill="#075985"
                    stroke="#bae6fd"
                    strokeWidth="0.8"
                  />
                </g>
              )}

              {/* Rooftop Pergola or Tank Wireframe */}
              {hasWaterTank && (
                <polygon
                  points="135,28 150,22 150,14 135,20"
                  fill="#0284c7"
                  stroke="#facc15"
                  strokeWidth="1"
                />
              )}

              {/* Isometric Coordinate Axis */}
              <line x1="20" y1="165" x2="40" y2="165" stroke="#38bdf8" strokeWidth="1" />
              <line x1="20" y1="165" x2="30" y2="155" stroke="#38bdf8" strokeWidth="1" />
              <line x1="20" y1="165" x2="20" y2="145" stroke="#38bdf8" strokeWidth="1" />
              <text x="44" y="167" fill="#7dd3fc" fontSize="6" fontFamily="monospace">
                X
              </text>
              <text x="32" y="153" fill="#7dd3fc" fontSize="6" fontFamily="monospace">
                Y
              </text>
              <text x="18" y="142" fill="#7dd3fc" fontSize="6" fontFamily="monospace">
                Z
              </text>
            </svg>
          )}
        </div>

        {/* Bottom Architectural Overlay Tag */}
        <div className="relative z-10 flex flex-wrap items-center justify-between border-t border-cyan-500/20 pt-2 text-[10px] text-cyan-200">
          <div className="flex items-center gap-1 font-mono">
            <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>MODEL: {bhkText}</span>
            <span className="text-cyan-400/50">|</span>
            <span>
              {floorCount} LEVEL{floorCount > 1 ? "S" : ""}
            </span>
          </div>

          <div className="flex items-center gap-2 font-mono text-cyan-300/80">
            {plan.constructionType && (
              <span className="rounded bg-cyan-950/60 px-1 py-0.5 text-[9px] uppercase">
                {plan.constructionType === "framed" ? "RCC FRAMED" : "LOAD BEARING"}
              </span>
            )}
            <span className="rounded bg-cyan-950/60 px-1 py-0.5 text-[9px] uppercase">
              {quality || "STANDARD"} SPEC
            </span>
          </div>
        </div>
      </div>

      {/* Summary Specifications Dashboard */}
      <div className="space-y-3 p-4">
        {/* Core Metric Pills */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-lg border border-border bg-secondary/30 p-2.5">
            <span className="text-[11px] font-medium text-muted-foreground">
              Calculated Plot Area
            </span>
            <p className="mt-0.5 text-sm font-bold tabular-nums text-foreground">
              {plotArea ? formatArea(plotArea) : "—"}
            </p>
          </div>

          <div className="rounded-lg border border-border bg-secondary/30 p-2.5">
            <span className="text-[11px] font-medium text-muted-foreground">Built-up Area</span>
            <p className="mt-0.5 text-sm font-bold tabular-nums text-foreground">
              {builtUpArea ? `${builtUpArea} sq.ft` : "Not specified"}
            </p>
          </div>
        </div>

        {/* Room & Feature Highlights */}
        <div className="rounded-lg border border-border/70 bg-card p-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Configuration Summary
          </div>

          <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
            {bedrooms > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-1 font-medium">
                <BedDouble className="size-3 text-primary" />
                {bedrooms} Bed{bedrooms > 1 ? "s" : ""}
              </span>
            )}
            {bathrooms > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-1 font-medium">
                <Bath className="size-3 text-primary" />
                {bathrooms} Bath{bathrooms > 1 ? "s" : ""}
              </span>
            )}
            {kitchens > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-1 font-medium">
                {kitchens} Kitchen{kitchens > 1 ? "s" : ""}
              </span>
            )}
            {livingRooms > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-1 font-medium">
                {livingRooms} Living
              </span>
            )}
            {parkingSpaces > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-1 font-medium">
                <Car className="size-3 text-primary" />
                {parkingSpaces} Car{parkingSpaces > 1 ? "s" : ""}
              </span>
            )}
            {hasBalcony && (
              <span className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-1 font-medium">
                Balcony
              </span>
            )}
            {hasLift && (
              <span className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-1 font-medium">
                Elevator / Lift
              </span>
            )}
          </div>

          {bedrooms === 0 && bathrooms === 0 && (
            <p className="mt-1 text-xs text-muted-foreground">
              Add rooms in Step 3 to populate your blueprint inventory.
            </p>
          )}
        </div>

        {/* Target Budget & Location Badge */}
        <div className="flex items-center justify-between border-t border-border/70 pt-2.5 text-xs">
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <MapPin className="size-3.5 text-primary" />
            <span className="font-medium text-foreground">
              {locationData?.label || "National average"}
            </span>
          </div>

          {targetBudget && (
            <div className="text-right">
              <span className="text-[10px] uppercase text-muted-foreground">Target: </span>
              <span className="font-bold text-foreground tabular-nums">
                {formatINR(Number(targetBudget) || 0)}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
