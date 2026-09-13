/**
 * BUILDWISE AI — Construction Timeline Estimation Engine.
 *
 * Implements realistic stage-based scheduling with critical-path dependencies,
 * multi-floor parallel sequencing, and scope-sensitive duration adjustment.
 */

export interface TimelineStage {
  id: number;
  name: string;
  category: "pre_construction" | "structural" | "envelope" | "services" | "finishing" | "handover";
  durationWeeks: number;
  startWeek: number;
  endWeek: number;
  dependencies: string[];
  activities: string[];
  criticalPath: boolean;
  statusText: string;
}

export interface Milestone {
  name: string;
  week: number;
  description: string;
}

export interface ProjectTimeline {
  totalWeeks: number;
  totalMonths: number;
  displayDuration: string;
  stages: TimelineStage[];
  criticalPathStages: string[];
  keyMilestones: Milestone[];
  summaryNote: string;
}

export interface TimelineInputParams {
  totalBuiltUpArea: number;
  floors: number;
  quality: "basic" | "standard" | "premium" | "luxury";
  hasBasement?: boolean;
  hasLift?: boolean;
  hasSolar?: boolean;
  hasFalseCeiling?: boolean;
  hasModularKitchen?: boolean;
  hasCompoundWall?: boolean;
  hasExteriorElevation?: boolean;
  hasLandscaping?: boolean;
}

export function computeConstructionTimeline(params: TimelineInputParams): ProjectTimeline {
  const {
    totalBuiltUpArea,
    floors = 1,
    quality = "standard",
    hasBasement = false,
    hasSolar = false,
    hasFalseCeiling = false,
    hasModularKitchen = false,
    hasCompoundWall = false,
    hasExteriorElevation = false,
    hasLandscaping = false,
  } = params;

  // Baseline scale based on built-up area (normalized around 1,200 sq.ft)
  const safeArea = Math.max(400, totalBuiltUpArea || 1200);
  const areaScale = Math.max(0.85, Math.min(1.45, Math.pow(safeArea / 1200, 0.22)));
  const safeFloors = Math.max(1, floors);

  // Quality detailing factors
  const qualityFactor =
    quality === "luxury" ? 1.25 : quality === "premium" ? 1.12 : quality === "basic" ? 0.9 : 1.0;

  /* ------------------------------------------------------------------ */
  /* Stage 1: Planning, Approvals & Site Prep                            */
  /* ------------------------------------------------------------------ */
  const s1Weeks = Math.max(3, Math.round(3.5 * (quality === "luxury" ? 1.2 : 1.0)));
  const s1Start = 1;
  const s1End = s1Start + s1Weeks - 1;

  /* ------------------------------------------------------------------ */
  /* Stage 2: Excavation & Foundation                                   */
  /* ------------------------------------------------------------------ */
  let s2Weeks = Math.max(3, Math.round(3.5 * areaScale));
  if (hasBasement) s2Weeks += 3; // deep shoring, excavation, raft and retaining wall
  const s2Start = s1End; // starts immediately as site prep completes
  const s2End = s2Start + s2Weeks - 1;

  /* ------------------------------------------------------------------ */
  /* Stage 3: RCC Structure & Slabs                                     */
  /* Formwork, rebar tying, casting & mandatory 21-day curing per floor */
  /* ------------------------------------------------------------------ */
  const rccPerFloorWeeks = 3.5;
  const s3Weeks = Math.max(4, Math.round((2.5 + safeFloors * rccPerFloorWeeks) * areaScale));
  const s3Start = s2End; // starts once plinth tie beams are cast
  const s3End = s3Start + s3Weeks - 1;

  /* ------------------------------------------------------------------ */
  /* Stage 4: Brickwork & Masonry                                       */
  /* Overlaps: can start once ground floor slab formwork is stripped     */
  /* ------------------------------------------------------------------ */
  const masonryWeeks = Math.max(3, Math.round((2.5 + safeFloors * 1.5) * areaScale));
  const s4Start = safeFloors > 1 ? s3Start + Math.round(rccPerFloorWeeks + 1) : s3Start + 2;
  const s4End = s4Start + masonryWeeks - 1;

  /* ------------------------------------------------------------------ */
  /* Stage 5: Plastering & Waterproofing                                */
  /* Internal gypsum/cement plaster, external sand-face, sunken toilets */
  /* ------------------------------------------------------------------ */
  let plasterWeeks = Math.max(
    3,
    Math.round((2.5 + safeFloors * 1.2) * areaScale * (quality === "luxury" ? 1.15 : 1.0)),
  );
  if (hasBasement) plasterWeeks += 1;
  const s5Start = s4Start + Math.max(2, Math.round(masonryWeeks * 0.5));
  const s5End = s5Start + plasterWeeks - 1;

  /* ------------------------------------------------------------------ */
  /* Stage 6: Plumbing & Electrical Concealment                         */
  /* Chasing in brickwork, CPVC lines, electrical conduits & boxes       */
  /* ------------------------------------------------------------------ */
  const servicesWeeks = Math.max(2, Math.round((2 + safeFloors * 0.8) * areaScale));
  const s6Start = s4Start + 1; // starts as soon as initial walls are up
  const s6End = Math.max(s5End - 1, s6Start + servicesWeeks - 1);

  /* ------------------------------------------------------------------ */
  /* Stage 7: Flooring & Tiling                                         */
  /* Vitrified tiles, granite, Italian marble wet-grinding (needs time) */
  /* ------------------------------------------------------------------ */
  let flooringWeeks = Math.max(3, Math.round((2.5 + safeFloors * 1.2) * areaScale));
  if (quality === "luxury") flooringWeeks += 2; // Italian marble multi-stage wet diamond polishing
  const s7Start = s5Start + Math.round(plasterWeeks * 0.7); // starts after internal plaster cures
  const s7End = s7Start + flooringWeeks - 1;

  /* ------------------------------------------------------------------ */
  /* Stage 8: Doors, Windows & Fabrication                              */
  /* Frames, UPVC/aluminium glazing, staircase railing, safety grills   */
  /* ------------------------------------------------------------------ */
  const fabWeeks = Math.max(2, Math.round((2 + safeFloors * 0.7) * areaScale));
  const s8Start = s7Start + 1;
  const s8End = s8Start + fabWeeks - 1;

  /* ------------------------------------------------------------------ */
  /* Stage 9: Painting & Finishes                                       */
  /* Putty coats, primer, 2 coats emulsion, false ceiling & millwork    */
  /* ------------------------------------------------------------------ */
  let paintWeeks = Math.max(3, Math.round((3 + safeFloors * 0.8) * qualityFactor * areaScale));
  if (hasFalseCeiling) paintWeeks += 1;
  if (hasModularKitchen) paintWeeks += 1;
  const s9Start = s7End - 1; // starts right as flooring tile grouting completes
  const s9End = s9Start + paintWeeks - 1;

  /* ------------------------------------------------------------------ */
  /* Stage 10: Exterior & Site Work                                     */
  /* Boundary wall, driveway paving, gate, solar PV, landscaping       */
  /* ------------------------------------------------------------------ */
  let siteWeeks = Math.max(2, Math.round(3 * areaScale));
  if (hasCompoundWall) siteWeeks += 1;
  if (hasExteriorElevation) siteWeeks += 1;
  if (hasSolar) siteWeeks += 0.5;
  if (hasLandscaping) siteWeeks += 0.5;
  siteWeeks = Math.round(siteWeeks);
  const s10Start = Math.max(s5End, s8Start + 1); // parallel with internal finishing
  const s10End = s10Start + siteWeeks - 1;

  /* ------------------------------------------------------------------ */
  /* Stage 11: Final Inspection & Handover                              */
  /* Fixture installation, MEP testing, deep cleaning, snag clearance   */
  /* ------------------------------------------------------------------ */
  const s11Weeks = Math.max(2, Math.round(2 * (quality === "luxury" ? 1.3 : 1.0)));
  const s11Start = Math.max(s9End, s10End);
  const s11End = s11Start + s11Weeks - 1;

  const totalWeeks = s11End;
  const totalMonths = Math.round((totalWeeks / 4.33) * 10) / 10;
  const lowerMonths = Math.max(4, Math.floor(totalMonths));
  const upperMonths = Math.ceil(totalMonths);
  const displayDuration =
    lowerMonths === upperMonths
      ? `~${lowerMonths} Months (${totalWeeks} Weeks)`
      : `${lowerMonths} – ${upperMonths} Months (${totalWeeks} Weeks)`;

  const stages: TimelineStage[] = [
    {
      id: 1,
      name: "Planning, Approvals & Site Prep",
      category: "pre_construction",
      durationWeeks: s1Weeks,
      startWeek: s1Start,
      endWeek: s1End,
      dependencies: ["None (Initial Phase)"],
      activities: [
        "Architectural & structural engineering blueprint validation",
        "Municipal sanction drawings & local body building approval",
        "Site clearing, soil bore test & temporary water/power connection",
        "Benchmark survey & building corner center-line layout marking",
      ],
      criticalPath: true,
      statusText: "Site setup & statutory clearances",
    },
    {
      id: 2,
      name: "Excavation & Foundation",
      category: "structural",
      durationWeeks: s2Weeks,
      startWeek: s2Start,
      endWeek: s2End,
      dependencies: ["Stage 1: Planning & Approvals"],
      activities: [
        hasBasement
          ? "Deep mechanical earth excavation & perimeter soil shoring"
          : "Footing trench excavation & Anti-termite soil chemical barrier",
        "Plain Cement Concrete (PCC 1:4:8) leveling bed placement",
        "TMT steel reinforcement for isolated/raft column footings",
        "Plinth tie-beam casting, damp-proof course (DPC) & murrum compaction",
      ],
      criticalPath: true,
      statusText: "Substructure & plinth stabilization",
    },
    {
      id: 3,
      name: "RCC Structure & Slabs",
      category: "structural",
      durationWeeks: s3Weeks,
      startWeek: s3Start,
      endWeek: s3End,
      dependencies: ["Stage 2: Foundation & Plinth"],
      activities: [
        "Reinforced concrete column shuttering, rebar alignment & casting",
        "Heavy-duty beam and slab scaffolding centering",
        "Concealed electrical conduit routing inside slab deck steel",
        `Monolithic concrete casting & mandatory 21-day water ponding curing for ${safeFloors} floor level(s)`,
      ],
      criticalPath: true,
      statusText: `Superstructure frame for ${safeFloors} floor(s)`,
    },
    {
      id: 4,
      name: "Brickwork & Masonry",
      category: "envelope",
      durationWeeks: masonryWeeks,
      startWeek: s4Start,
      endWeek: s4End,
      dependencies: ["Stage 3: Ground Floor RCC Slab De-shuttering"],
      activities: [
        "9-inch peripheral perimeter weather brick/block masonry walls",
        "4.5-inch interior partition room walls with bond beams",
        "Precast RCC door & window lintels with chajja projections",
        "Bathroom sunken slab brick filling and slope preparation",
      ],
      criticalPath: false,
      statusText: "Room partition & envelope masonry",
    },
    {
      id: 5,
      name: "Plastering & Waterproofing",
      category: "envelope",
      durationWeeks: plasterWeeks,
      startWeek: s5Start,
      endWeek: s5End,
      dependencies: ["Stage 4: Masonry Wall Curing"],
      activities: [
        "Polymeric multi-coat waterproofing in bathroom sunken slabs & terrace",
        "12mm internal cement plaster or gypsum smooth wall leveling",
        "20mm external two-coat sand-faced waterproof cement plaster",
        "Groove detailing around window frames and architectural features",
      ],
      criticalPath: true,
      statusText: "Waterproofing barrier & surface leveling",
    },
    {
      id: 6,
      name: "Plumbing & Electrical Concealment",
      category: "services",
      durationWeeks: servicesWeeks,
      startWeek: s6Start,
      endWeek: s6End,
      dependencies: ["Stage 4: Room Masonry Walls"],
      activities: [
        "Wall chasing & rigid PVC electrical conduit routing with metal switch boxes",
        "CPVC concealed hot/cold waterline plumbing with pressure testing",
        "SWR PVC vertical drainage stacks & bathroom sewer lines",
        "Main distribution board (DB) and inverter wiring drops",
      ],
      criticalPath: false,
      statusText: "Internal conduits & rough MEP services",
    },
    {
      id: 7,
      name: "Flooring & Tiling",
      category: "finishing",
      durationWeeks: flooringWeeks,
      startWeek: s7Start,
      endWeek: s7End,
      dependencies: ["Stage 5: Plaster Curing", "Stage 6: Concealed Services"],
      activities: [
        quality === "luxury"
          ? "Large-format Italian marble slab laying & 7-step diamond wet-polishing"
          : "Vitrified tile / polished granite layout & leveling with epoxy grout",
        "Bathroom ceramic anti-skid floor tiles & 7-ft glazed wall dado tiling",
        "Kitchen counter quartz/granite slab installation & sink setting",
        "Skirting and threshold marble strips at room transitions",
      ],
      criticalPath: true,
      statusText: "Flooring, marble polishing & dado tiles",
    },
    {
      id: 8,
      name: "Doors, Windows & Fabrication",
      category: "finishing",
      durationWeeks: fabWeeks,
      startWeek: s8Start,
      endWeek: s8End,
      dependencies: ["Stage 7: Floor Tiling Levels"],
      activities: [
        "Teak wood main entrance door frame & shutter fitting with mortise locks",
        "UPVC / powder-coated aluminium glazed sliding window installation",
        "Staircase SS 304 / toughened glass safety balustrade fixing",
        "Balcony safety railings & external metal fabrication work",
      ],
      criticalPath: false,
      statusText: "Joinery, glazing & safety railings",
    },
    {
      id: 9,
      name: "Painting & Finishes",
      category: "finishing",
      durationWeeks: paintWeeks,
      startWeek: s9Start,
      endWeek: s9End,
      dependencies: ["Stage 7: Flooring Completion", "Stage 8: Glazing Enclosure"],
      activities: [
        hasFalseCeiling
          ? "Gypsum ceiling framing, board fixing & LED cove lighting trough finishing"
          : "Ceiling POP borders & surface skimming",
        "Two coats of water-resistant wall putty & alkali-resistant acrylic primer",
        "Two coats of premium interior emulsion paint with silk sheen finish",
        hasModularKitchen
          ? "Factory-finished modular kitchen cabinetry and wardrobe joinery mounting"
          : "Basic carpentry fittings & interior hardware installation",
      ],
      criticalPath: true,
      statusText: "Painting, false ceiling & joinery",
    },
    {
      id: 10,
      name: "Exterior & Site Work",
      category: "envelope",
      durationWeeks: siteWeeks,
      startWeek: s10Start,
      endWeek: s10End,
      dependencies: ["Stage 5: External Plastering"],
      activities: [
        hasCompoundWall
          ? "Perimeter masonry compound wall coping & designer entrance gate installation"
          : "Site boundary finishing & entrance paving",
        hasSolar
          ? "Rooftop on-grid solar photovoltaic panel framing & inverter cabling"
          : "Terrace reflective cool-roof waterproofing tiles",
        hasExteriorElevation
          ? "Exterior 3D elevation stone cladding, louvers & silicone weathercoat paint"
          : "Weatherproof exterior silicone emulsion painting",
        hasLandscaping
          ? "Driveway interlocking paver blocks, garden edging & rainwater percolation pit"
          : "Setback concrete aprons & rainwater collection drains",
      ],
      criticalPath: false,
      statusText: "Perimeter works, solar & elevation",
    },
    {
      id: 11,
      name: "Final Inspection & Handover",
      category: "handover",
      durationWeeks: s11Weeks,
      startWeek: s11Start,
      endWeek: s11End,
      dependencies: ["Stage 9: Internal Painting", "Stage 10: Exterior Works"],
      activities: [
        "Modular switch plates, LED light fixtures & sanitaryware brassware trim installation",
        "Electrical circuit load testing & MEP pressure line leak audit",
        "Deep floor machine scrubbing, window cleaning & construction debris haul-off",
        "Snag list audit, key handover ceremony & completion certification",
      ],
      criticalPath: true,
      statusText: "Testing, commissioning & handover",
    },
  ];

  const keyMilestones: Milestone[] = [
    {
      name: "Foundation & Plinth Complete",
      week: s2End,
      description: "Substructure columns and tie beams cast; ready for vertical superstructure.",
    },
    {
      name: "RCC Structural Frame Topped Out",
      week: s3End,
      description: `All ${safeFloors} floor slab(s) cast and cured; primary building skeleton completed.`,
    },
    {
      name: "Building Envelope Weather-Tight",
      week: s5End,
      description:
        "External masonry, plastering and waterproofing finished; interior works protected.",
    },
    {
      name: "Wet Trades & Flooring Done",
      week: s7End,
      description: "All tiles, stone, and marble laid and cured; dry trades ready to proceed.",
    },
    {
      name: "Ready for Handover",
      week: s11End,
      description: "Deep cleaned, MEP tested, quality audited, and certified ready for occupancy.",
    },
  ];

  const criticalPathStages = stages.filter((s) => s.criticalPath).map((s) => s.name);

  const summaryNote = `This approximate construction timeline of ${displayDuration} is calculated using a Critical Path Method (CPM) tailored to Indian residential building standards. It coordinates RCC curing times (21 days per slab), staggered masonry/MEP trade overlap, and site finishing logistics for a ${safeFloors}-floor structure of ${safeArea.toLocaleString("en-IN")} sq.ft with ${quality} quality specifications.`;

  return {
    totalWeeks,
    totalMonths,
    displayDuration,
    stages,
    criticalPathStages,
    keyMilestones,
    summaryNote,
  };
}
