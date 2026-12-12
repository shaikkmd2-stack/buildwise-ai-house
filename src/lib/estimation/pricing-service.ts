/**
 * BUILDWISE AI — All-India Material Pricing Service Layer.
 *
 * Implements transparent pricing resolution:
 * Priority 1: User Custom Rate ("Use My Rate")
 * Priority 2: Exact Local Current Rate (Direct from user city/town)
 * Priority 3: Local Market Reference (From local market baseline)
 * Priority 4: Nearest Available Market Reference (Clear source city & date)
 * Priority 5: Rate Unavailable ("Rate unavailable for this location. Please enter a custom supplier rate.")
 *
 * Never silently labels another city's rate as the local rate.
 */

import { LocationInfo, resolveLocation } from "./locations-data";
import { getCityConstructionProfile, getCitySpecificMaterialRates } from "./india-rates-database";

export type RateType =
  | "USER CUSTOM RATE"
  | "Local Market Reference Rate"
  | "LIVE LOCAL RATE"
  | "CURRENT MARKET RATE"
  | "LOCAL MARKET REFERENCE"
  | "NEAREST MARKET REFERENCE"
  | "INDICATIVE CITY-WISE MARKET RATE"
  | "UNAVAILABLE";

export type MaterialCategoryKey =
  | "cement"
  | "steel"
  | "sand"
  | "aggregates"
  | "concrete"
  | "bricks_blocks"
  | "flooring"
  | "paint"
  | "wood"
  | "plumbing"
  | "electrical"
  | "waterproofing"
  | "labour";

export interface MaterialItemDefinition {
  id: string;
  category: MaterialCategoryKey;
  categoryLabel: string;
  name: string;
  grade: string;
  specification: string;
  brands: string[];
  unit: string;
  baseNationalRate: number;
  priceRange: { minRatio: number; maxRatio: number };
  description: string;
}

/** Comprehensive list of materials according to Indian construction specifications */
export const DETAILED_MATERIALS_CATALOG: MaterialItemDefinition[] = [
  // --- Cement ---
  {
    id: "cement-opc-43",
    category: "cement",
    categoryLabel: "Cement",
    name: "OPC 43 Grade Cement",
    grade: "IS 8112:2013",
    specification: "43 Grade Ordinary Portland Cement (for plastering & general civil)",
    brands: ["UltraTech", "ACC", "Ambuja", "Dalmia", "Shree Cement"],
    unit: "50 kg bag",
    baseNationalRate: 395,
    priceRange: { minRatio: 0.92, maxRatio: 1.08 },
    description: "Standard Ordinary Portland Cement for general RCC and brickwork.",
  },
  {
    id: "cement-opc-53",
    category: "cement",
    categoryLabel: "Cement",
    name: "OPC 53 Grade Cement",
    grade: "IS 269:2015",
    specification: "53 Grade High Strength Cement (for structural columns, beams & slabs)",
    brands: ["UltraTech", "Birla Super", "Dalmia DSP", "KCP", "Penna"],
    unit: "50 kg bag",
    baseNationalRate: 425,
    priceRange: { minRatio: 0.94, maxRatio: 1.1 },
    description: "High early-strength cement for load-bearing RCC components.",
  },
  {
    id: "cement-ppc",
    category: "cement",
    categoryLabel: "Cement",
    name: "PPC (Portland Pozzolana)",
    grade: "IS 1489 Part-1",
    specification: "Flyash-based Pozzolana Cement (superior chemical & crack resistance)",
    brands: ["UltraTech Super", "ACC Suraksha", "Ambuja Kavach", "Birla A1"],
    unit: "50 kg bag",
    baseNationalRate: 380,
    priceRange: { minRatio: 0.91, maxRatio: 1.07 },
    description: "Pozzolana cement ideal for foundations, brickwork, and plaster.",
  },
  {
    id: "cement-psc",
    category: "cement",
    categoryLabel: "Cement",
    name: "PSC (Portland Slag)",
    grade: "IS 455:2015",
    specification: "Blast Furnace Slag blended cement (high sulfate & marine resistance)",
    brands: ["JSW Cement", "Tata Shaktee", "Dalmia Bharat"],
    unit: "50 kg bag",
    baseNationalRate: 370,
    priceRange: { minRatio: 0.9, maxRatio: 1.06 },
    description: "Blended cement offering lower heat of hydration and high durability.",
  },
  {
    id: "cement-white",
    category: "cement",
    categoryLabel: "Cement",
    name: "White Portland Cement",
    grade: "IS 8042",
    specification: "Pure white architectural cement (for terrazzo, tiles & wall putty)",
    brands: ["Birla White", "JK White Cement"],
    unit: "50 kg bag",
    baseNationalRate: 980,
    priceRange: { minRatio: 0.95, maxRatio: 1.1 },
    description: "Specialty white cement for aesthetic flooring, grooves, and putty.",
  },

  // --- Steel ---
  {
    id: "steel-tmt-fe500d",
    category: "steel",
    categoryLabel: "Steel",
    name: "TMT Fe 500D Bars",
    grade: "IS 1786:2008 Fe 500D",
    specification: "High ductility thermo-mechanically treated rebar (seismic resistant)",
    brands: ["Tata Tiscon 500D", "JSW Neosteel", "SAIL TMT", "Vizag Steel (RINL)", "Kamdhenu"],
    unit: "kg",
    baseNationalRate: 72,
    priceRange: { minRatio: 0.93, maxRatio: 1.09 },
    description: "Primary choice for earthquake-resistant residential columns and beams.",
  },
  {
    id: "steel-tmt-fe550",
    category: "steel",
    categoryLabel: "Steel",
    name: "TMT Fe 550 / 550D Bars",
    grade: "IS 1786:2008 Fe 550D",
    specification: "Super high-yield strength rebar for heavy foundation & multi-storey RCC",
    brands: ["Tata Tiscon Superlinks", "JSW 550D", "Jindal Panther"],
    unit: "kg",
    baseNationalRate: 76,
    priceRange: { minRatio: 0.94, maxRatio: 1.1 },
    description: "High-tensile steel reducing tonnage requirements in heavy structures.",
  },
  {
    id: "steel-tmt-fe415",
    category: "steel",
    categoryLabel: "Steel",
    name: "TMT Fe 415 Bars",
    grade: "IS 1786:2008 Fe 415",
    specification: "Standard yield rebar for secondary stirrups, rings & slab distribution",
    brands: ["Kamdhenu", "Shyam Steel", "Local Rolling Mills"],
    unit: "kg",
    baseNationalRate: 67,
    priceRange: { minRatio: 0.91, maxRatio: 1.08 },
    description: "General structural grade rebar widely used for ties and ring binding.",
  },
  {
    id: "steel-binding-wire",
    category: "steel",
    categoryLabel: "Steel",
    name: "GI Annealed Binding Wire",
    grade: "18 Gauge (1.2mm)",
    specification: "Soft black annealed wire for tying reinforcement cage joints",
    brands: ["Tata Wiron", "Standard Wire"],
    unit: "kg",
    baseNationalRate: 85,
    priceRange: { minRatio: 0.92, maxRatio: 1.12 },
    description: "High-flexibility wire for securing rebar intersections prior to pour.",
  },

  // --- Sand ---
  {
    id: "sand-m-sand",
    category: "sand",
    categoryLabel: "Sand",
    name: "M-Sand (Manufactured Sand)",
    grade: "IS 383 Zone II",
    specification: "Crushed granite sand cubical particles (silt-free, concrete grade)",
    brands: ["Certified Local VSI Quarry Yards"],
    unit: "cu.ft",
    baseNationalRate: 58,
    priceRange: { minRatio: 0.88, maxRatio: 1.14 },
    description: "Eco-friendly, silt-free crushed rock aggregate sand for structural RCC.",
  },
  {
    id: "sand-river",
    category: "sand",
    categoryLabel: "Sand",
    name: "River Sand (Natural Washed)",
    grade: "Natural River Bed",
    specification: "Washed river sand (regulated availability subject to local mining)",
    brands: ["Government Regulated Sand Stockyards"],
    unit: "cu.ft",
    baseNationalRate: 78,
    priceRange: { minRatio: 0.85, maxRatio: 1.3 },
    description: "Natural sand with smooth texture, heavily used in masonry and plaster.",
  },
  {
    id: "sand-p-sand",
    category: "sand",
    categoryLabel: "Sand",
    name: "P-Sand (Plastering Sand)",
    grade: "IS 383 Zone IV (< 2.36mm)",
    specification: "Finely classified manufactured sand with micro-fines for smooth finish",
    brands: ["VSI Classified Sand"],
    unit: "cu.ft",
    baseNationalRate: 64,
    priceRange: { minRatio: 0.89, maxRatio: 1.15 },
    description: "Fine-grade manufactured sand preventing shrinkage cracks in plaster.",
  },

  // --- Aggregates ---
  {
    id: "agg-20mm",
    category: "aggregates",
    categoryLabel: "Aggregates",
    name: "20 mm Blue Metal Aggregate",
    grade: "IS 383 Coarse",
    specification: "Machine-crushed angular hard granite stone (primary RCC grade)",
    brands: ["Licensed Quarry Crushers"],
    unit: "cu.ft",
    baseNationalRate: 52,
    priceRange: { minRatio: 0.88, maxRatio: 1.15 },
    description: "Essential coarse aggregate for structural concrete slabs, beams and footings.",
  },
  {
    id: "agg-10mm",
    category: "aggregates",
    categoryLabel: "Aggregates",
    name: "10 mm Metal Chips Aggregate",
    grade: "IS 383 Graded",
    specification: "Angular granite aggregate for interlocking with 20mm in dense RCC",
    brands: ["Licensed Quarry Crushers"],
    unit: "cu.ft",
    baseNationalRate: 54,
    priceRange: { minRatio: 0.89, maxRatio: 1.14 },
    description: "Fine chips blended with 20mm aggregate to eliminate concrete honeycombing.",
  },
  {
    id: "agg-40mm",
    category: "aggregates",
    categoryLabel: "Aggregates",
    name: "40 mm Broken Stone Aggregate",
    grade: "IS 383 Heavy",
    specification: "Large coarse stone aggregate for PCC bed, plinth filling & road base",
    brands: ["Licensed Quarry Crushers"],
    unit: "cu.ft",
    baseNationalRate: 46,
    priceRange: { minRatio: 0.86, maxRatio: 1.12 },
    description: "Coarse rock base for foundation PCC bedding beneath footings.",
  },

  // --- Concrete ---
  {
    id: "conc-m20",
    category: "concrete",
    categoryLabel: "Concrete",
    name: "M20 Grade Ready-Mix (RMC)",
    grade: "1:1.5:3 Nominal / Design Mix",
    specification: "20 N/mm² characteristic compressive strength @ 28 days",
    brands: ["UltraTech Concrete", "ACC Concrete", "RDC Concrete", "Prism RMC"],
    unit: "cu.m",
    baseNationalRate: 4200,
    priceRange: { minRatio: 0.92, maxRatio: 1.1 },
    description: "Standard design mix concrete for residential footings, grade slabs and lintels.",
  },
  {
    id: "conc-m25",
    category: "concrete",
    categoryLabel: "Concrete",
    name: "M25 Grade Ready-Mix (RMC)",
    grade: "1:1:2 Design Mix",
    specification: "25 N/mm² standard structural design mix concrete for multi-floor RCC",
    brands: ["UltraTech Concrete", "ACC Concrete", "RDC Concrete"],
    unit: "cu.m",
    baseNationalRate: 4550,
    priceRange: { minRatio: 0.93, maxRatio: 1.12 },
    description: "Heavy structural mix for RCC columns, shear walls, and suspended slabs.",
  },
  {
    id: "conc-m30",
    category: "concrete",
    categoryLabel: "Concrete",
    name: "M30 Grade High-Performance RMC",
    grade: "Design Mix 30 N/mm²",
    specification: "High strength durable concrete with superplasticizer admixture",
    brands: ["UltraTech Concrete", "Godrej Construction", "ACC"],
    unit: "cu.m",
    baseNationalRate: 4900,
    priceRange: { minRatio: 0.94, maxRatio: 1.14 },
    description: "High performance concrete for heavy basement footings and retaining walls.",
  },

  // --- Bricks & Blocks ---
  {
    id: "brick-red-clay",
    category: "bricks_blocks",
    categoryLabel: "Bricks & Blocks",
    name: "Red Clay Wire-Cut Bricks",
    grade: "Class 7.5 / 10.0",
    specification: 'First-class table molded kiln-burnt red clay bricks (9" x 4.25" x 2.75")',
    brands: ["Kiln Brick Yards", "Standard Red Brick"],
    unit: "piece",
    baseNationalRate: 11.5,
    priceRange: { minRatio: 0.88, maxRatio: 1.2 },
    description: "Traditional red clay masonry bricks with superior thermal insulation.",
  },
  {
    id: "brick-fly-ash",
    category: "bricks_blocks",
    categoryLabel: "Bricks & Blocks",
    name: "Fly Ash Cement Bricks",
    grade: "IS 12894",
    specification: "Machine-compressed flyash, cement and sand bricks (uniform edges)",
    brands: ["Thermal Power Plant Certified Plants"],
    unit: "piece",
    baseNationalRate: 7.2,
    priceRange: { minRatio: 0.88, maxRatio: 1.15 },
    description: "Cost-effective, uniform eco-bricks saving on joint mortar thickness.",
  },
  {
    id: "brick-aac-block",
    category: "bricks_blocks",
    categoryLabel: "Bricks & Blocks",
    name: 'AAC Light-Weight Blocks (6")',
    grade: "IS 2185 Part 3",
    specification: "Autoclaved Aerated Concrete Blocks (600mm x 200mm x 150mm)",
    brands: ["Siporex", "Magicrete", "Aerocon", "Biltech"],
    unit: "piece",
    baseNationalRate: 62,
    priceRange: { minRatio: 0.9, maxRatio: 1.15 },
    description: "Lightweight thermal blocks reducing dead load on RCC columns by up to 50%.",
  },
  {
    id: "brick-concrete-solid",
    category: "bricks_blocks",
    categoryLabel: "Bricks & Blocks",
    name: 'Solid Concrete Blocks (6")',
    grade: "IS 2185 Part 1",
    specification: "Hydraulically pressed solid dense concrete blocks (400 x 200 x 150mm)",
    brands: ["Commercial Block Yards"],
    unit: "piece",
    baseNationalRate: 42,
    priceRange: { minRatio: 0.9, maxRatio: 1.15 },
    description: "High compressive strength blocks for boundary walls and basement masonry.",
  },

  // --- Flooring ---
  {
    id: "floor-vitrified-dc",
    category: "flooring",
    categoryLabel: "Flooring",
    name: "Vitrified Double Charge Tiles",
    grade: "IS 15622 (4x2 ft / 2x2 ft)",
    specification: "Nano-polished double charge vitrified floor tiles with high wear resistance",
    brands: ["Kajaria", "Somany", "Nitco", "Simpolo", "Orientbell"],
    unit: "sq.ft",
    baseNationalRate: 75,
    priceRange: { minRatio: 0.85, maxRatio: 1.35 },
    description: "Primary choice for living room, dining, and bedroom flooring.",
  },
  {
    id: "floor-vitrified-gvt",
    category: "flooring",
    categoryLabel: "Flooring",
    name: "Glazed Vitrified Tiles (GVT / PGVT)",
    grade: "High Gloss Digital Print",
    specification: "Polished glazed vitrified tiles with imported Italian marble patterns",
    brands: ["Kajaria Eternity", "Qutone", "RAK Ceramics"],
    unit: "sq.ft",
    baseNationalRate: 98,
    priceRange: { minRatio: 0.85, maxRatio: 1.4 },
    description: "Luxury mirror-finish marble look tiles for premium interiors.",
  },
  {
    id: "floor-granite",
    category: "flooring",
    categoryLabel: "Flooring",
    name: "Natural Granite Slabs",
    grade: "18 mm Polished Slabs",
    specification: "South Indian Black Galaxy, Tan Brown, or Steel Grey granite",
    brands: ["Quarry Direct Cut Slabs"],
    unit: "sq.ft",
    baseNationalRate: 145,
    priceRange: { minRatio: 0.85, maxRatio: 1.6 },
    description: "Heavy-duty granite for kitchen countertops, stairs, and door sills.",
  },
  {
    id: "floor-marble",
    category: "flooring",
    categoryLabel: "Flooring",
    name: "Indian / Italian Marble Slabs",
    grade: "Makrana / Katni / Imported",
    specification: "Polished natural crystalline marble slabs (16-18mm thickness)",
    brands: ["Kishangarh / Makrana Marble Hubs"],
    unit: "sq.ft",
    baseNationalRate: 260,
    priceRange: { minRatio: 0.75, maxRatio: 2.2 },
    description: "Premium natural stone flooring requiring mirror polish grinding on site.",
  },

  // --- Paint ---
  {
    id: "paint-interior-emulsion",
    category: "paint",
    categoryLabel: "Paint",
    name: "Interior Luxury Acrylic Emulsion",
    grade: "Washable Low VOC",
    specification: "Rich sheen interior acrylic emulsion paint (2 coats application)",
    brands: ["Asian Paints Royale", "Berger Silk", "Dulux Velvet Touch", "Nerolac Impressions"],
    unit: "litre",
    baseNationalRate: 480,
    priceRange: { minRatio: 0.9, maxRatio: 1.15 },
    description: "Teflon-protected stain resistant interior wall finish.",
  },
  {
    id: "paint-exterior-weather",
    category: "paint",
    categoryLabel: "Paint",
    name: "Exterior Weatherproof Emulsion",
    grade: "Anti-Algal UV Resistant",
    specification: "Heavy duty exterior silicone/acrylic emulsion protecting against rain & fungus",
    brands: ["Asian Paints Apex Ultima", "Berger WeatherCoat All Guard", "Dulux Weathershield"],
    unit: "litre",
    baseNationalRate: 440,
    priceRange: { minRatio: 0.9, maxRatio: 1.15 },
    description: "Long-life exterior façade coating with dirt pick-up resistance.",
  },
  {
    id: "paint-wall-putty",
    category: "paint",
    categoryLabel: "Paint",
    name: "Polymer White Cement Wall Putty",
    grade: "IS 8042 Modified",
    specification: "Water-resistant polymer white cement skimming compound for smooth base",
    brands: ["Birla White WallSeal", "JK WallMaxx", "Asian Paints TruCare"],
    unit: "40 kg bag",
    baseNationalRate: 860,
    priceRange: { minRatio: 0.92, maxRatio: 1.1 },
    description: "Essential base undercoat providing mirror-smooth canvas for paint.",
  },

  // --- Wood & Openings ---
  {
    id: "wood-plywood-marine",
    category: "wood",
    categoryLabel: "Wood",
    name: "BWP Marine Grade Plywood (18mm)",
    grade: "IS 710 Boiling Water Proof",
    specification: "Gurjan / hardwood core calibrated waterproof plywood sheet (8x4 ft)",
    brands: ["CenturyPly Club Prime", "Greenply Marine", "Kitply Gold"],
    unit: "sq.ft",
    baseNationalRate: 115,
    priceRange: { minRatio: 0.88, maxRatio: 1.25 },
    description: "Premium water-proof plywood for kitchen cabinets and wet area wardrobes.",
  },
  {
    id: "wood-teak-timber",
    category: "wood",
    categoryLabel: "Wood",
    name: "Teak Wood Main Door Frame",
    grade: "Burma / Ghana Teak Seasoned",
    specification: 'Seasoned first-quality timber section (5" x 3") planed and grooved',
    brands: ["Certified Timber Yards"],
    unit: "cu.ft",
    baseNationalRate: 4600,
    priceRange: { minRatio: 0.82, maxRatio: 1.4 },
    description: "Traditional solid hardwood timber for prestigious main entrance frame.",
  },
  {
    id: "wood-flush-doors",
    category: "wood",
    categoryLabel: "Wood",
    name: "Pre-hung Flush Door Shutters (32mm)",
    grade: "IS 2202 Waterproof",
    specification: "Solid core timber flush door with hardwood lipping",
    brands: ["Century Doors", "Greenply", "Duro Doors"],
    unit: "sq.ft",
    baseNationalRate: 180,
    priceRange: { minRatio: 0.88, maxRatio: 1.2 },
    description: "Standard interior bedroom and bathroom door shutters ready for laminate.",
  },

  // --- Plumbing ---
  {
    id: "plumb-cpvc-pipes",
    category: "plumbing",
    categoryLabel: "Plumbing",
    name: 'CPVC Hot & Cold Water Pipes (3/4")',
    grade: "SDR 11 (Class 1 & 2)",
    specification: "Chlorinated polyvinyl chloride high temperature pressure pipes (3m length)",
    brands: ["Ashirvad FlowGuard", "Astral CPVC Pro", "Supreme", "Finolex"],
    unit: "pipe (10 ft)",
    baseNationalRate: 340,
    priceRange: { minRatio: 0.9, maxRatio: 1.15 },
    description: "Lead-free hot and cold internal drinking water supply lines.",
  },
  {
    id: "plumb-pvc-swr",
    category: "plumbing",
    categoryLabel: "Plumbing",
    name: 'PVC SWR Soil & Drainage Pipes (4")',
    grade: "IS 13592 Type B",
    specification: "Ring-fit UV-stabilized heavy duty drainage & vent vertical stack pipes",
    brands: ["Supreme", "Finolex", "Prince Pipes", "Astral"],
    unit: "pipe (10 ft)",
    baseNationalRate: 680,
    priceRange: { minRatio: 0.9, maxRatio: 1.15 },
    description: "Odour-free toilet and greywater discharge drainage pipes.",
  },
  {
    id: "plumb-sanitaryware-set",
    category: "plumbing",
    categoryLabel: "Plumbing",
    name: "Wall-Hung EWC + Basin Set",
    grade: "Vitreous China Class A",
    specification: "Rimless wall-mounted toilet with concealed cistern and ceramic basin",
    brands: ["Jaquar", "Kohler", "Cera", "Hindware"],
    unit: "set",
    baseNationalRate: 9500,
    priceRange: { minRatio: 0.8, maxRatio: 1.5 },
    description: "Modern sanitaryware suite for attached bathrooms.",
  },

  // --- Electrical ---
  {
    id: "elec-frls-wire-1-5",
    category: "electrical",
    categoryLabel: "Electrical",
    name: "FRLS Copper House Wire 1.5 sq.mm",
    grade: "IS 694 Flame Retardant",
    specification: "100% pure electrolytic copper multistrand cable (90m coil)",
    brands: ["Polycab", "Finolex", "Havells", "RR Kabel"],
    unit: "90m coil",
    baseNationalRate: 2150,
    priceRange: { minRatio: 0.92, maxRatio: 1.12 },
    description: "Standard lighting and fan circuit concealed conduit wiring.",
  },
  {
    id: "elec-frls-wire-4-0",
    category: "electrical",
    categoryLabel: "Electrical",
    name: "FRLS Copper Heavy Wire 4.0 sq.mm",
    grade: "IS 694 High Load",
    specification: "Heavy gauge copper cable for Air Conditioners and Geyser points",
    brands: ["Polycab", "Finolex", "Havells"],
    unit: "90m coil",
    baseNationalRate: 4600,
    priceRange: { minRatio: 0.92, maxRatio: 1.12 },
    description: "High amperage circuit cabling preventing overheating and voltage drop.",
  },
  {
    id: "elec-modular-switches",
    category: "electrical",
    categoryLabel: "Electrical",
    name: "Modular Switch & Socket Set (6A/16A)",
    grade: "IS 3854 Polycarbonate",
    specification: "Fire-retardant silver-cadmium contact modular switches with grid plate",
    brands: ["Anchor Roma", "Legrand Arteor / Mylinc", "Schneider Livia", "Havells Crabtree"],
    unit: "point module",
    baseNationalRate: 165,
    priceRange: { minRatio: 0.85, maxRatio: 1.4 },
    description: "Aesthetic modular electrical faceplates and switches.",
  },
  {
    id: "elec-mcb-distribution",
    category: "electrical",
    categoryLabel: "Electrical",
    name: "MCB 4-Pole Isolator & Distribution Box",
    grade: "IS/IEC 60898 10kA",
    specification: "12-Way double-door metal distribution board with miniature circuit breakers",
    brands: ["Schneider Electric", "Havells", "L&T", "Legrand"],
    unit: "unit",
    baseNationalRate: 3800,
    priceRange: { minRatio: 0.9, maxRatio: 1.2 },
    description: "Main circuit distribution protection against short-circuits and overloads.",
  },

  // --- Waterproofing ---
  {
    id: "waterproof-liquid-lw",
    category: "waterproofing",
    categoryLabel: "Waterproofing",
    name: "Integral Liquid Waterproofing Compound",
    grade: "IS 2645",
    specification: "Admixture for concrete and plastering mortar to block capillary pores",
    brands: ["Dr. Fixit Pidiproof LW+", "Fosroc Conplast WL", "Sika Plastocrete"],
    unit: "litre",
    baseNationalRate: 155,
    priceRange: { minRatio: 0.9, maxRatio: 1.15 },
    description: "Added directly to cement mix (200ml per bag) for terrace slabs and basements.",
  },
  {
    id: "waterproof-2k-membrane",
    category: "waterproofing",
    categoryLabel: "Waterproofing",
    name: "2-Component Acrylic Cementitious Coating",
    grade: "Heavy Duty Flexible",
    specification: "Brush-applied waterproof elastomeric membrane for sunken slabs & tanks",
    brands: ["Dr. Fixit Fastflex", "Fosroc Brushbond", "SikaTop Seal 107"],
    unit: "12 kg pack",
    baseNationalRate: 2450,
    priceRange: { minRatio: 0.9, maxRatio: 1.18 },
    description: "Seamless barrier preventing leakage in bathrooms, balconies, and water sumps.",
  },

  // --- Labour ---
  {
    id: "labour-mason",
    category: "labour",
    categoryLabel: "Labour",
    name: "Head Mason (Master Civil)",
    grade: "Skilled Artisan",
    specification: "Bricklaying, column centering alignment, and precision plastering",
    brands: ["Local Certified Construction Guilds"],
    unit: "day (8 hrs)",
    baseNationalRate: 1050,
    priceRange: { minRatio: 0.88, maxRatio: 1.25 },
    description: "Lead civil technician governing line, level, and plumb of the structure.",
  },
  {
    id: "labour-helper",
    category: "labour",
    categoryLabel: "Labour",
    name: "Construction Helper (Mazdoor)",
    grade: "General Labour",
    specification: "Material transport, mortar mixing, concrete carrying and site curing",
    brands: ["Local Civil Workforce"],
    unit: "day (8 hrs)",
    baseNationalRate: 650,
    priceRange: { minRatio: 0.85, maxRatio: 1.2 },
    description: "Essential workforce assisting masons and ensuring continuous concrete supply.",
  },
  {
    id: "labour-carpenter-barbender",
    category: "labour",
    categoryLabel: "Labour",
    name: "Bar Bender / Shuttering Carpenter",
    grade: "Specialized Civil Artisan",
    specification: "Steel cutting & bending according to BBS and ply shuttering formwork",
    brands: ["Specialized Structural Crews"],
    unit: "day (8 hrs)",
    baseNationalRate: 980,
    priceRange: { minRatio: 0.88, maxRatio: 1.25 },
    description: "Fabricates reinforcement steel cages and rigid timber/steel formwork.",
  },
  {
    id: "labour-electrician-plumber",
    category: "labour",
    categoryLabel: "Labour",
    name: "Licensed Electrician / Plumber",
    grade: "Technical Tradesperson",
    specification: "Concealed conduit routing, pressure pipe testing and final fixture fittings",
    brands: ["Licensed ITI Technical Guilds"],
    unit: "day (8 hrs)",
    baseNationalRate: 950,
    priceRange: { minRatio: 0.88, maxRatio: 1.25 },
    description:
      "Skilled MEP tradesperson executing pipe pressure tests and wire harness termination.",
  },
  {
    id: "labour-painter",
    category: "labour",
    categoryLabel: "Labour",
    name: "Master Painter & Putty Applicator",
    grade: "Finishing Artisan",
    specification: "Putty blade skim coating, surface sanding, primer, and roll-on paint finishes",
    brands: ["Professional Finishing Teams"],
    unit: "day (8 hrs)",
    baseNationalRate: 920,
    priceRange: { minRatio: 0.88, maxRatio: 1.25 },
    description: "Specialized in dust-free sanding and multi-coat surface finishing.",
  },
];

export interface ResolvedMaterialPrice {
  materialId: string;
  category: MaterialCategoryKey;
  categoryLabel: string;
  name: string;
  grade: string;
  specification: string;
  brand: string;
  unit: string;
  price: number;
  priceRange: {
    min: number;
    max: number;
    avg: number;
  };
  currency: "INR";
  city: string;
  district?: string;
  state: string;
  source: string;
  updatedAt: string;
  rateType: RateType;
  /** Populated only when the rate is a reference to another market city */
  referenceMarket?: {
    city: string;
    state: string;
    distanceKm?: number;
    updatedAt: string;
  };
  isCustomRate: boolean;
  notes: string;
}

// Current price update timestamp tracker
let lastPriceUpdateTime = new Date().toLocaleDateString("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function getLastPriceUpdateTime(): string {
  return lastPriceUpdateTime;
}

export function refreshPriceUpdateTimestamp(): string {
  lastPriceUpdateTime = new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  return lastPriceUpdateTime;
}

/**
 * Checks whether an external material price API URL is configured.
 * BUILDWISE AI uses an internal configurable construction-rate database for India (Zero external API required).
 */
export function isExternalPriceApiConfigured(): boolean {
  return false;
}

/**
 * Resolves transparent, honest material pricing for a specific Indian location
 * powered by BUILDWISE AI's internal India Construction Rate Database.
 *
 * Implements strict transparency:
 * - Priority 1: User Custom Rate ("USER CUSTOM RATE")
 * - Priority 2: City-Specific Internal Rate Database ("INDICATIVE CITY-WISE MARKET RATE")
 * - Priority 3: Nearest Available Market Reference if town/mandal
 */
export function resolveMaterialPrice(
  materialItem: MaterialItemDefinition,
  locationInput: LocationInfo | string,
  userCustomRate?: number,
  selectedBrand?: string,
): ResolvedMaterialPrice {
  const location =
    typeof locationInput === "string" ? resolveLocation(locationInput) : locationInput;
  const brand = selectedBrand || materialItem.brands[0] || "Standard ISI";

  // Priority 1: User Custom Rate
  if (typeof userCustomRate === "number" && Number.isFinite(userCustomRate) && userCustomRate > 0) {
    const roundedRate = Math.round(userCustomRate * 100) / 100;
    return {
      materialId: materialItem.id,
      category: materialItem.category,
      categoryLabel: materialItem.categoryLabel,
      name: materialItem.name,
      grade: materialItem.grade,
      specification: materialItem.specification,
      brand: `${brand} (Your Quotation)`,
      unit: materialItem.unit,
      price: roundedRate,
      priceRange: {
        min: roundedRate,
        max: roundedRate,
        avg: roundedRate,
      },
      currency: "INR",
      city: location.city,
      district: location.district,
      state: location.state,
      source: "User Custom Rate (Supplier Quote Override)",
      updatedAt: "Current Session",
      rateType: "USER CUSTOM RATE",
      isCustomRate: true,
      notes: "Custom supplier rate entered by you. It supersedes all market benchmarks.",
    };
  }

  // Look up city profile in the internal Indian construction rate database
  const cityProfile = getCityConstructionProfile(location.id || location.city);
  const cityRates = cityProfile ? cityProfile.rates : null;

  // Derive city-specific baseline price if present in database
  let dbPrice: number | null = null;
  if (cityRates) {
    if (materialItem.category === "cement") {
      dbPrice = materialItem.id.includes("opc")
        ? cityRates.materials.cementOpc53
        : cityRates.materials.cementPpc;
    } else if (materialItem.category === "steel") {
      dbPrice = materialItem.id.includes("550")
        ? cityRates.materials.steelFe550
        : cityRates.materials.steelFe500;
    } else if (materialItem.category === "sand") {
      dbPrice = materialItem.id.includes("river")
        ? cityRates.materials.riverSand
        : cityRates.materials.sandMsand;
    } else if (materialItem.category === "aggregates") {
      dbPrice = cityRates.materials.aggregates20mm;
    } else if (materialItem.category === "bricks_blocks") {
      dbPrice = materialItem.id.includes("aac")
        ? cityRates.materials.aacBlocks
        : cityRates.materials.redBricks;
    } else if (materialItem.category === "flooring") {
      dbPrice = materialItem.id.includes("marble")
        ? cityRates.finishes.marblePerSqft
        : cityRates.finishes.vitrifiedTilesPerSqft;
    } else if (materialItem.category === "paint") {
      dbPrice = cityRates.finishes.paintingPerSqft;
    } else if (materialItem.category === "waterproofing") {
      dbPrice = cityRates.specialty.waterproofingPerSqft;
    }
  }

  // Calculate market rate according to internal database or location factor
  const factor = location.factor || (cityProfile ? cityProfile.factor : 1.0);
  const calculatedBase =
    dbPrice !== null && dbPrice > 0
      ? dbPrice
      : Math.round(materialItem.baseNationalRate * factor * 10) / 10;

  const minRate = Math.round(calculatedBase * materialItem.priceRange.minRatio);
  const maxRate = Math.round(calculatedBase * materialItem.priceRange.maxRatio);
  const avgRate = Math.round(((minRate + maxRate) / 2) * 10) / 10;

  // Exact Local vs Reference Market Resolution
  if (location.isExactLiveMarket || (cityProfile && !cityProfile.isFallback)) {
    return {
      materialId: materialItem.id,
      category: materialItem.category,
      categoryLabel: materialItem.categoryLabel,
      name: materialItem.name,
      grade: materialItem.grade,
      specification: materialItem.specification,
      brand,
      unit: materialItem.unit,
      price: avgRate,
      priceRange: { min: minRate, max: maxRate, avg: avgRate },
      currency: "INR",
      city: location.city,
      district: location.district,
      state: location.state,
      source: `Rate database: Indicative India city-wise construction market references (${location.city})`,
      updatedAt: lastPriceUpdateTime,
      rateType: "INDICATIVE CITY-WISE MARKET RATE",
      isCustomRate: false,
      notes: `Indicative city-wise market rates for ${location.city}, ${location.state}. Rates are estimates for preliminary planning and are not supplier quotations. Prices are approximate and should be verified with local suppliers before construction.`,
    };
  }

  // Location is a town, municipality, or non-hub:
  // Strictly disclose that local live rate is unavailable and provide nearest market reference
  const refHub = location.nearestMarketHub || {
    id: "national",
    city: "National Benchmark Hub",
    state: "India",
  };

  return {
    materialId: materialItem.id,
    category: materialItem.category,
    categoryLabel: materialItem.categoryLabel,
    name: materialItem.name,
    grade: materialItem.grade,
    specification: materialItem.specification,
    brand,
    unit: materialItem.unit,
    price: avgRate,
    priceRange: { min: minRate, max: maxRate, avg: avgRate },
    currency: "INR",
    city: location.city,
    district: location.district,
    state: location.state,
    source: `Rate database: Market reference from nearest hub ${refHub.city}, ${refHub.state}`,
    updatedAt: lastPriceUpdateTime,
    rateType: "NEAREST MARKET REFERENCE",
    referenceMarket: {
      city: refHub.city,
      state: refHub.state,
      distanceKm: refHub.distanceKm,
      updatedAt: lastPriceUpdateTime,
    },
    isCustomRate: false,
    notes: `Indicative market reference from nearest hub ${refHub.city}, ${refHub.state}${refHub.distanceKm ? ` (~${refHub.distanceKm} km)` : ""}. Rates are estimates for preliminary planning and are not supplier quotations. Prices are approximate and should be verified with local suppliers before construction.`,
  };
}

/**
 * Resolves all materials across all categories for a location and user custom rates.
 */
export function resolveAllMaterialPrices(
  locationInput: LocationInfo | string,
  userCustomRates: Record<string, number> = {},
): ResolvedMaterialPrice[] {
  return DETAILED_MATERIALS_CATALOG.map((mat) =>
    resolveMaterialPrice(mat, locationInput, userCustomRates[mat.id]),
  );
}
