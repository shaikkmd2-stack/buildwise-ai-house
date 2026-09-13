/**
 * BUILDWISE AI — Internal Configurable Construction Rate Database for India
 *
 * Architecture:
 * - City -> Category -> Material -> Specification -> Unit -> Rate
 * - Zero external API dependency (no VITE_MATERIAL_PRICE_API_URL required)
 * - Transparent multi-unit calculations (bags, tonnes, cu.ft, m³, pieces, litres, sq.ft, running ft, points, days)
 * - Covers all 46+ specified Indian cities + "Other City" (regional baseline fallback)
 * - Rate Source Label: "Rate database: Indicative India city-wise construction market references"
 * - Disclaimer: "Rates are estimates for preliminary planning and are not supplier quotations."
 */

export interface MaterialSpecificationRate {
  label: string;
  specification: string;
  unit: string;
  rate: number; // in INR (₹)
  secondaryUnit?: string;
  secondaryRate?: number;
  gradeOrBrand?: string;
}

export interface CityLabourRates {
  mason: number; // ₹/day
  helper: number; // ₹/day
  barBender: number; // ₹/day
  carpenter: number; // ₹/day
  painter: number; // ₹/day
  electrician: number; // ₹/day
  plumber: number; // ₹/day
  blendedDaily: number; // ₹/day weighted average
}

export interface CityConstructionRates {
  // Substructure & Civil Core
  cement: {
    opc: MaterialSpecificationRate; // 50 kg bag (OPC 43/53)
    ppc: MaterialSpecificationRate; // 50 kg bag (PPC Fly Ash)
    premium: MaterialSpecificationRate; // 50 kg bag (Weather-plus / Composite)
  };
  steel: {
    fe415: MaterialSpecificationRate; // tonne / kg
    fe500: MaterialSpecificationRate; // tonne / kg (Tata / JSW / Jindal)
    fe500d: MaterialSpecificationRate; // tonne / kg (Earthquake resistant)
  };
  sand: {
    riverSand: MaterialSpecificationRate; // cu.ft (m³)
    mSand: MaterialSpecificationRate; // cu.ft (Manufactured sand)
    plasteringSand: MaterialSpecificationRate; // cu.ft (P-Sand)
  };
  aggregate: {
    coarse20mm: MaterialSpecificationRate; // cu.ft (20mm blue metal)
    coarse10mm: MaterialSpecificationRate; // cu.ft (10mm/12mm chips)
  };
  bricks: {
    redClay: MaterialSpecificationRate; // piece (Standard Class I burnt clay)
    flyAsh: MaterialSpecificationRate; // piece (Fly ash brick)
    aacBlock: MaterialSpecificationRate; // piece (AAC block 600x200x150mm)
  };
  rmc: {
    m20: MaterialSpecificationRate; // m³ (Ready Mix M20)
    m25: MaterialSpecificationRate; // m³ (Ready Mix M25)
  };

  // Finishes & Architectural
  flooring: {
    ceramic: MaterialSpecificationRate; // sq.ft
    vitrified: MaterialSpecificationRate; // sq.ft (Double Charge 4x2 / 2x2)
    granite: MaterialSpecificationRate; // sq.ft
    marble: MaterialSpecificationRate; // sq.ft (Indian / Italian)
  };
  wallTiles: {
    standardCeramic: MaterialSpecificationRate; // sq.ft (Bathroom & kitchen dado)
    designerVitrified: MaterialSpecificationRate; // sq.ft
  };
  granite: {
    polishedBlack: MaterialSpecificationRate; // sq.ft (Counters & steps)
    tanBrown: MaterialSpecificationRate; // sq.ft
  };
  marble: {
    makranaIndian: MaterialSpecificationRate; // sq.ft
    italianBotticino: MaterialSpecificationRate; // sq.ft
  };
  paint: {
    economy: MaterialSpecificationRate; // litre (Distemper / basic emulsion)
    standard: MaterialSpecificationRate; // litre (Premium Acrylic + Putty + Primer)
    premium: MaterialSpecificationRate; // litre (Royale Luxury Sheen / PU)
  };
  doors: {
    flush: MaterialSpecificationRate; // piece (Laminated flush door)
    hardwood: MaterialSpecificationRate; // piece (Sal/Honne frame + panel)
    premiumTeak: MaterialSpecificationRate; // piece (Burma/CP Teak solid main door)
  };
  windows: {
    aluminium: MaterialSpecificationRate; // sq.ft (2/3-track powder coated)
    upvc: MaterialSpecificationRate; // sq.ft (UPVC sliding with mesh)
    premiumSystem: MaterialSpecificationRate; // sq.ft (Architectural thermal system)
  };
  glass: {
    annealed5mm: MaterialSpecificationRate; // sq.ft
    toughened12mm: MaterialSpecificationRate; // sq.ft
  };
  plywood: {
    commercialMR: MaterialSpecificationRate; // sq.ft (18mm)
    bwpMarine: MaterialSpecificationRate; // sq.ft (18mm IS 710)
  };

  // Services & Inclusions
  waterproofing: {
    standardPolymer: MaterialSpecificationRate; // sq.ft (2-coat cementitious brush)
    premiumMembrane: MaterialSpecificationRate; // sq.ft (SBS/APP elastomeric membrane)
  };
  plumbing: {
    economyPvcCpvc: MaterialSpecificationRate; // metre
    standardCpvc: MaterialSpecificationRate; // metre (Astral/Ashirvad SDR-11 + SWR)
    premiumDual: MaterialSpecificationRate; // metre (Multi-layer composite + pressure)
  };
  electrical: {
    economyFr: MaterialSpecificationRate; // metre (FR wire & ISI conduits)
    standardFrls: MaterialSpecificationRate; // metre (FRLS Copper + Polycab/Havells)
    premiumZeroHalogen: MaterialSpecificationRate; // metre (ZHFR wire + automation ready)
    electricalPoint: MaterialSpecificationRate; // point (Concealed conduit + box + switch)
  };
  sanitaryware: {
    economy: MaterialSpecificationRate; // piece (Floor EWC + basic CP)
    standard: MaterialSpecificationRate; // piece (Wall-hung EWC + Jaquar/Cera diverter)
    premium: MaterialSpecificationRate; // piece (Kohler/Grohe rimless + thermostatic)
  };
  kitchen: {
    standardModular: MaterialSpecificationRate; // running ft (Marine ply + laminate)
    premiumModular: MaterialSpecificationRate; // running ft (Acrylic/PU + quartz)
  };
  falseCeiling: {
    gypsumBoard: MaterialSpecificationRate; // sq.ft (Saint-Gobain channel ceiling)
    designerWoodenRaft: MaterialSpecificationRate; // sq.ft
  };
  roofing: {
    waterproofScreed: MaterialSpecificationRate; // sq.ft
    mangaloreClayTiles: MaterialSpecificationRate; // sq.ft
  };
}

export interface CityProfile {
  id: string;
  name: string;
  state: string;
  region: "South" | "North" | "West" | "East" | "Central";
  tier: "metro" | "tier2" | "tier3";
  isOtherCity?: boolean;
  notes?: string;
  logisticsFactor: number; // 0.95 to 1.10 transport & local overhead factor
  labourRates: CityLabourRates;
  rates: CityConstructionRates;
}

// Regional archetype builders for precise city calibration
function buildCityRates(baseMultiplier: {
  cementAdj: number;
  steelAdj: number;
  sandAdj: number;
  mSandAdj: number;
  brickAdj: number;
  aacAdj: number;
  aggregateAdj: number;
  flooringAdj: number;
  labourMason: number;
  labourHelper: number;
  labourTrades: number;
  logisticsFactor: number;
}): { labourRates: CityLabourRates; rates: CityConstructionRates; logisticsFactor: number } {
  const mMason = baseMultiplier.labourMason;
  const mHelper = baseMultiplier.labourHelper;
  const mTrades = baseMultiplier.labourTrades;
  const blended = Math.round((mMason * 3 + mHelper * 4 + mTrades * 3) / 10);

  const cementBase = 370 * baseMultiplier.cementAdj;
  const steelTonBase = 66000 * baseMultiplier.steelAdj;
  const sandBase = 58 * baseMultiplier.sandAdj;
  const mSandBase = 46 * baseMultiplier.mSandAdj;
  const aggBase = 38 * baseMultiplier.aggregateAdj;
  const brickBase = 8.5 * baseMultiplier.brickAdj;
  const aacBase = 62 * baseMultiplier.aacAdj;
  const floorBase = baseMultiplier.flooringAdj;

  return {
    logisticsFactor: baseMultiplier.logisticsFactor,
    labourRates: {
      mason: Math.round(mMason),
      helper: Math.round(mHelper),
      barBender: Math.round(mTrades),
      carpenter: Math.round(mTrades * 1.05),
      painter: Math.round(mTrades * 0.95),
      electrician: Math.round(mTrades * 1.05),
      plumber: Math.round(mTrades * 1.05),
      blendedDaily: blended,
    },
    rates: {
      cement: {
        opc: {
          label: "OPC 53 Grade Cement",
          specification: "UltraTech / ACC / Ambuja 53 Grade for RCC frame & slab casting",
          unit: "50 kg bag",
          rate: Math.round(cementBase * 1.05),
          gradeOrBrand: "IS 12269 Grade 53",
        },
        ppc: {
          label: "PPC Fly-Ash Blended Cement",
          specification: "Standard Portland Pozzolana Cement for masonry mortar & plastering",
          unit: "50 kg bag",
          rate: Math.round(cementBase * 0.94),
          gradeOrBrand: "IS 1489 Part 1",
        },
        premium: {
          label: "Premium Water-Shield Cement",
          specification: "UltraTech Weather Plus / ACC Gold water-repellent micro-fine cement",
          unit: "50 kg bag",
          rate: Math.round(cementBase * 1.16),
          gradeOrBrand: "Water-Shield Specialized",
        },
      },
      steel: {
        fe415: {
          label: "Fe 415 TMT Steel Bars",
          specification: "Secondary re-rolled ribbed TMT bars for non-critical RCC elements",
          unit: "tonne",
          rate: Math.round(steelTonBase * 0.93),
          secondaryUnit: "kg",
          secondaryRate: Math.round((steelTonBase * 0.93) / 1000),
          gradeOrBrand: "Fe 415 Grade",
        },
        fe500: {
          label: "Fe 500 Primary TMT Bars",
          specification: "Tata Tiscon / JSW Neosteel / Jindal Panther primary structural grade",
          unit: "tonne",
          rate: Math.round(steelTonBase),
          secondaryUnit: "kg",
          secondaryRate: Math.round(steelTonBase / 1000),
          gradeOrBrand: "Fe 500 Primary",
        },
        fe500d: {
          label: "Fe 500D High Ductility TMT",
          specification: "Earthquake resistant high-elongation ductile rebar (IS 1786)",
          unit: "tonne",
          rate: Math.round(steelTonBase * 1.06),
          secondaryUnit: "kg",
          secondaryRate: Math.round((steelTonBase * 1.06) / 1000),
          gradeOrBrand: "Fe 500D Ductile",
        },
      },
      sand: {
        riverSand: {
          label: "River Sand (Natural Coarse)",
          specification: "Natural screened river bed sand for structural concrete & masonry",
          unit: "cu.ft",
          rate: Math.round(sandBase),
          secondaryUnit: "m³",
          secondaryRate: Math.round(sandBase * 35.315),
          gradeOrBrand: "Zone II River Sand",
        },
        mSand: {
          label: "M-Sand (Manufactured Concrete Sand)",
          specification: "Washed three-stage VSI crushed granite sand for RCC work",
          unit: "cu.ft",
          rate: Math.round(mSandBase),
          secondaryUnit: "m³",
          secondaryRate: Math.round(mSandBase * 35.315),
          gradeOrBrand: "IS 383 Zone II M-Sand",
        },
        plasteringSand: {
          label: "P-Sand (Plastering Grade)",
          specification: "Micro-fine washed sand for smooth internal & external wall plaster",
          unit: "cu.ft",
          rate: Math.round(mSandBase * 1.15),
          secondaryUnit: "m³",
          secondaryRate: Math.round(mSandBase * 1.15 * 35.315),
          gradeOrBrand: "IS 1542 Plaster Sand",
        },
      },
      aggregate: {
        coarse20mm: {
          label: "20mm Coarse Aggregate (Blue Metal)",
          specification: "Machine crushed angular granite/basalt gravel for RCC slabs & beams",
          unit: "cu.ft",
          rate: Math.round(aggBase),
          secondaryUnit: "m³",
          secondaryRate: Math.round(aggBase * 35.315),
          gradeOrBrand: "IS 383 20mm Graded",
        },
        coarse10mm: {
          label: "10mm / 12mm Down Aggregate",
          specification: "Secondary fine aggregate for congested column rebar & thin lintels",
          unit: "cu.ft",
          rate: Math.round(aggBase * 1.08),
          secondaryUnit: "m³",
          secondaryRate: Math.round(aggBase * 1.08 * 35.315),
          gradeOrBrand: "IS 383 10mm Graded",
        },
      },
      bricks: {
        redClay: {
          label: "Red Clay Bricks (Class I)",
          specification: "Standard wire-cut or kiln-burnt red clay bricks (9 x 4.25 x 2.75 in)",
          unit: "piece",
          rate: Math.round(brickBase * 10) / 10,
          gradeOrBrand: "Class 7.5 Burnt Clay",
        },
        flyAsh: {
          label: "Fly Ash Bricks",
          specification: "Uniform steam-cured high density fly ash cement bricks",
          unit: "piece",
          rate: Math.round(brickBase * 0.72 * 10) / 10,
          gradeOrBrand: "IS 12894 Standard",
        },
        aacBlock: {
          label: "AAC Lightweight Blocks",
          specification: "Autoclaved Aerated Concrete thermal blocks (600 × 200 × 150 mm)",
          unit: "piece",
          rate: Math.round(aacBase),
          gradeOrBrand: "IS 2185 Grade 1",
        },
      },
      rmc: {
        m20: {
          label: "RMC M20 Ready-Mix Concrete",
          specification: "Batching plant design mix with superplasticizers (1:1.5:3 equivalent)",
          unit: "m³",
          rate: Math.round(4400 * baseMultiplier.cementAdj),
          gradeOrBrand: "Design Mix M20",
        },
        m25: {
          label: "RMC M25 High Strength Concrete",
          specification:
            "High workability M25 design mix for columns, shear walls & long-span slabs",
          unit: "m³",
          rate: Math.round(4850 * baseMultiplier.cementAdj),
          gradeOrBrand: "Design Mix M25",
        },
      },
      flooring: {
        ceramic: {
          label: "Ceramic Floor Tiles",
          specification: "Standard glazed anti-skid ceramic tiles (300 × 300 mm / 600 × 600 mm)",
          unit: "sq.ft",
          rate: Math.round(52 * floorBase),
          gradeOrBrand: "Kajaria / Somany Grade A",
        },
        vitrified: {
          label: "Vitrified Glazed Tiles (4×2 ft)",
          specification: "Double-charge or high-gloss GVT large format vitrified tiles",
          unit: "sq.ft",
          rate: Math.round(82 * floorBase),
          gradeOrBrand: "Qutone / Kajaria / Simpolo",
        },
        granite: {
          label: "Polished Granite Stone",
          specification: "18-20mm pre-polished South Black / Tan Brown granite stone",
          unit: "sq.ft",
          rate: Math.round(145 * floorBase),
          gradeOrBrand: "First Choice South Granite",
        },
        marble: {
          label: "Natural Marble Flooring",
          specification: "Makrana white / Imported Italian Botticino marble with diamond polishing",
          unit: "sq.ft",
          rate: Math.round(275 * floorBase),
          gradeOrBrand: "Premium Natural Slab",
        },
      },
      wallTiles: {
        standardCeramic: {
          label: "Glazed Ceramic Wall Tiles",
          specification: "Glossy digital wall dado tiles for bathrooms & kitchen up to 7ft",
          unit: "sq.ft",
          rate: Math.round(48 * floorBase),
          gradeOrBrand: "Digital 12x18 / 12x24",
        },
        designerVitrified: {
          label: "Full-Body Designer Dado Tiles",
          specification: "Anti-fungal seamless full-body vitrified wall tiles",
          unit: "sq.ft",
          rate: Math.round(78 * floorBase),
          gradeOrBrand: "Designer Satin 4x2",
        },
      },
      granite: {
        polishedBlack: {
          label: "Jet Black Polished Granite",
          specification: "Chamfered 18mm jet black granite for kitchen slab & staircase treads",
          unit: "sq.ft",
          rate: Math.round(165 * floorBase),
          gradeOrBrand: "Premium Jet Black",
        },
        tanBrown: {
          label: "Steel Grey / Tan Brown Granite",
          specification: "Hard-wearing flecked granite for window sills, risers & balconies",
          unit: "sq.ft",
          rate: Math.round(125 * floorBase),
          gradeOrBrand: "Natural Steel Grey",
        },
      },
      marble: {
        makranaIndian: {
          label: "Indian Makrana / Banswara Marble",
          specification: "White crystalline natural Indian marble cut slabs",
          unit: "sq.ft",
          rate: Math.round(175 * floorBase),
          gradeOrBrand: "Makrana Pure Grade",
        },
        italianBotticino: {
          label: "Imported Italian Marble (Botticino/Dyna)",
          specification: "Resin-treated 20mm imported Italian slab with mirror epoxy polish",
          unit: "sq.ft",
          rate: Math.round(480 * floorBase),
          gradeOrBrand: "First Choice Italian",
        },
      },
      paint: {
        economy: {
          label: "Economy Distemper / Basic Emulsion",
          specification: "Acrylic washable distemper with single coat primer",
          unit: "litre",
          rate: 195,
          gradeOrBrand: "Asian Paints Tractor / Berger",
        },
        standard: {
          label: "Standard Premium Acrylic Emulsion",
          specification: "2 coats acrylic wall putty + 1 coat primer + 2 coats premium emulsion",
          unit: "litre",
          rate: 315,
          gradeOrBrand: "Asian Paints Apcolite / Nerolac",
        },
        premium: {
          label: "Luxury Royale / Silk Emulsion",
          specification:
            "Teflon-surface dirt-resistant Royale emulsion with PU exterior weather coat",
          unit: "litre",
          rate: 540,
          gradeOrBrand: "Asian Paints Royale Luxury / Apex Ultima",
        },
      },
      doors: {
        flush: {
          label: "Laminated Flush Door with Frame",
          specification:
            "Solid core BWR flush shutter (32mm) with PVC/laminate facing & hardwood frame",
          unit: "piece",
          rate: 4800,
          gradeOrBrand: "Greenply / Century standard",
        },
        hardwood: {
          label: "Sal / Honne Hardwood Panel Door",
          specification:
            "Seasoned Sal wood 4x2.5 inch frame with moulded skin door & SS mortise lock",
          unit: "piece",
          rate: 8500,
          gradeOrBrand: "Seasoned Hardwood",
        },
        premiumTeak: {
          label: "First-Class Solid Teakwood Main Door",
          specification:
            "Burma/CP Teak carved 38mm solid door with brass designer handles & multi-locking system",
          unit: "piece",
          rate: 34000,
          gradeOrBrand: "Grade 1 Solid Teak",
        },
      },
      windows: {
        aluminium: {
          label: "Powder-Coated Aluminium Windows",
          specification:
            "Jindal extruded section 3-track sliding window with float glass & nylon mesh",
          unit: "sq.ft",
          rate: 285,
          gradeOrBrand: "Jindal Section 1.2mm",
        },
        upvc: {
          label: "UPVC Sliding Window with SS Mesh",
          specification:
            "Multi-chambered galvanized steel reinforced UPVC profiles (Fenesta/Kommerling)",
          unit: "sq.ft",
          rate: 460,
          gradeOrBrand: "Fenesta / Prominance 2.5mm",
        },
        premiumSystem: {
          label: "Architectural System Aluminium",
          specification:
            "Slim-sightline thermal break system aluminium with 6mm toughened DGU glass",
          unit: "sq.ft",
          rate: 890,
          gradeOrBrand: "Schüco / Reynaers Style",
        },
      },
      glass: {
        annealed5mm: {
          label: "5mm Clear Float Glass",
          specification: "Saint-Gobain or ModiGuard distortion-free clear float glass",
          unit: "sq.ft",
          rate: 65,
          gradeOrBrand: "Saint-Gobain 5mm",
        },
        toughened12mm: {
          label: "12mm Toughened Architectural Glass",
          specification:
            "High-impact heat-strengthened glass for railings, shower enclosures & partitions",
          unit: "sq.ft",
          rate: 195,
          gradeOrBrand: "Toughened Grade A",
        },
      },
      plywood: {
        commercialMR: {
          label: "18mm Commercial MR Grade Plywood",
          specification: "Moisture resistant gurjan face plywood for internal cabinetry carcass",
          unit: "sq.ft",
          rate: 78,
          gradeOrBrand: "IS 303 MR Commercial",
        },
        bwpMarine: {
          label: "18mm BWP Marine Grade Plywood",
          specification:
            "Boiling water proof (72 hour test) phenolic bonded marine ply for wet areas",
          unit: "sq.ft",
          rate: 128,
          gradeOrBrand: "IS 710 Marine Grade",
        },
      },
      waterproofing: {
        standardPolymer: {
          label: "Polymer Modified Cementitious Coating",
          specification:
            "Dr. Fixit 2-coat flexible acrylic polymer coating with glass fiber reinforcement mesh",
          unit: "sq.ft",
          rate: 42,
          gradeOrBrand: "Dr. Fixit Fastflex / Pidilite",
        },
        premiumMembrane: {
          label: "Elastomeric Bituminous Torch-on Membrane",
          specification:
            "3mm APP/SBS modified polyester reinforced waterproofing membrane with protective screed",
          unit: "sq.ft",
          rate: 68,
          gradeOrBrand: "Fosroc / STP Proofex",
        },
      },
      plumbing: {
        economyPvcCpvc: {
          label: "Concealed PVC/CPVC Supply & Waste Line",
          specification: "Class 1 SDR-11 CPVC pipes for hot & cold supply, with PVC SWR soil lines",
          unit: "metre",
          rate: 145,
          gradeOrBrand: "Supreme / Finolex",
        },
        standardCpvc: {
          label: "Astral / Ashirvad SDR-11 Heavy CPVC",
          specification:
            "High-pressure lead-free NSF-certified CPVC pipes & fittings with ring-fit SWR drainage",
          unit: "metre",
          rate: 215,
          gradeOrBrand: "Astral / Ashirvad Heavy",
        },
        premiumDual: {
          label: "Multi-Layer Composite & Acoustical SWR",
          specification:
            "PEX-AL-PEX multi-layer composite drinking water line with silent drainage pipes",
          unit: "metre",
          rate: 340,
          gradeOrBrand: "Geberit / Astral Silencio",
        },
      },
      electrical: {
        economyFr: {
          label: "ISI Certified FR Copper Wiring",
          specification:
            "1.5/2.5/4.0 sq.mm fire-retardant PVC insulated copper conductors with PVC conduit",
          unit: "metre",
          rate: 34,
          gradeOrBrand: "Anchor / Finolex FR",
        },
        standardFrls: {
          label: "FRLS Copper Wire & Modular Switches",
          specification:
            "Flame Retardant Low Smoke copper cable (Polycab/Havells) with Legrand/Roma switches",
          unit: "metre",
          rate: 48,
          gradeOrBrand: "Polycab FRLS / Legrand Arteor",
        },
        premiumZeroHalogen: {
          label: "Zero Halogen (ZHFR) Wire & Smart Automation",
          specification:
            "Eco-safe zero halogen copper wire + surge protection + smart-relay modular plates",
          unit: "metre",
          rate: 72,
          gradeOrBrand: "Schneider / Crabtree Murano",
        },
        electricalPoint: {
          label: "Concealed Point Wiring (Power / Light)",
          specification:
            "Concealed heavy-duty conduit, continuous ground wire, metal modular box & switch plate",
          unit: "point",
          rate: 850,
          gradeOrBrand: "Complete Point Installation",
        },
      },
      sanitaryware: {
        economy: {
          label: "Vitreous China Floor-Mounted EWC & Basin",
          specification:
            "Standard white floor-mounted commode with plastic cistern & standard bib taps",
          unit: "piece",
          rate: 3400,
          gradeOrBrand: "Parryware / Cera Economy",
        },
        standard: {
          label: "Rimless Wall-Hung EWC & Concealed Cistern",
          specification:
            "Cera / Jaquar rimless toilet with concealed dual-flush tank, single lever diverter & basin",
          unit: "piece",
          rate: 9200,
          gradeOrBrand: "Jaquar / Hindware Italian",
        },
        premium: {
          label: "Kohler / Grohe Designer Sanitary Suite",
          specification:
            "Kohler wall-hung EWC with soft close seat, thermostatic rain-shower & quartz vanity basin",
          unit: "piece",
          rate: 22500,
          gradeOrBrand: "Kohler / Grohe Artize",
        },
      },
      kitchen: {
        standardModular: {
          label: "Modular Kitchen (BWP Ply + Laminate)",
          specification:
            "Marine ply cabinets with high-gloss laminate shutters, SS 304 wire baskets & telescopic channels",
          unit: "running ft",
          rate: 1450,
          gradeOrBrand: "BWP Ply + Merino Laminate",
        },
        premiumModular: {
          label: "Luxury Acrylic / PU Kitchen + Quartz Counter",
          specification:
            "Anti-fingerprint acrylic shutters with Blum soft-close tandem drawers & quartz stone top",
          unit: "running ft",
          rate: 2650,
          gradeOrBrand: "Blum Hardware + Caesarstone",
        },
      },
      falseCeiling: {
        gypsumBoard: {
          label: "Gypsum Board False Ceiling",
          specification:
            "Saint-Gobain Gypboard 12.5mm suspended on galvanized steel grid with cove lighting groove",
          unit: "sq.ft",
          rate: 110,
          gradeOrBrand: "Saint-Gobain Gypboard",
        },
        designerWoodenRaft: {
          label: "POP & Fluted Wooden Designer Ceiling",
          specification:
            "Multi-tiered false ceiling with recessed LED profiles and charcoal/timber fluted rafters",
          unit: "sq.ft",
          rate: 185,
          gradeOrBrand: "Designer Timber / POP",
        },
      },
      roofing: {
        waterproofScreed: {
          label: "Terrace Waterproofing & Heat Screed",
          specification:
            "Brick-bat coba or polymeric waterproofing with slope screed and heat-reflective tiles",
          unit: "sq.ft",
          rate: 55,
          gradeOrBrand: "Heat-Reflective Screed",
        },
        mangaloreClayTiles: {
          label: "Sloped Mangalore Clay Roof Tiles",
          specification:
            "Traditional weather-resistant terracotta interlocking roof tiles laid over concrete slope",
          unit: "sq.ft",
          rate: 95,
          gradeOrBrand: "Terracotta Clay Tile",
        },
      },
    },
  };
}

// ---------------------------------------------------------------------------
// 46+ ALL-INDIA CITIES RATE CONFIGURATION DATABASE
// ---------------------------------------------------------------------------

export const INDIA_CITIES_RATES: Record<string, CityProfile> = {
  // 1. Mumbai
  mumbai: {
    id: "mumbai",
    name: "Mumbai",
    state: "Maharashtra",
    region: "West",
    tier: "metro",
    notes: "High transport, strict municipal transit windows and highest skilled labour rates.",
    ...buildCityRates({
      cementAdj: 1.07,
      steelAdj: 1.04,
      sandAdj: 1.34, // Natural river sand restricted, high haulage from Thane/Raigad
      mSandAdj: 1.15,
      brickAdj: 1.18,
      aacAdj: 1.08,
      aggregateAdj: 1.22,
      flooringAdj: 1.12,
      labourMason: 1180,
      labourHelper: 780,
      labourTrades: 1100,
      logisticsFactor: 1.08,
    }),
  },

  // 2. Delhi (NCR)
  delhi: {
    id: "delhi",
    name: "Delhi",
    state: "Delhi NCR",
    region: "North",
    tier: "metro",
    notes: "Strict seasonal winter construction bans (GRAP-4) and high environmental compliance.",
    ...buildCityRates({
      cementAdj: 1.02,
      steelAdj: 1.01,
      sandAdj: 1.1,
      mSandAdj: 1.05,
      brickAdj: 1.12, // High grade Haryana/UP red clay bricks
      aacAdj: 1.02,
      aggregateAdj: 1.14,
      flooringAdj: 1.04,
      labourMason: 1050,
      labourHelper: 690,
      labourTrades: 980,
      logisticsFactor: 1.04,
    }),
  },

  // 3. Bengaluru
  bengaluru: {
    id: "bengaluru",
    name: "Bengaluru",
    state: "Karnataka",
    region: "South",
    tier: "metro",
    notes:
      "Pioneer in M-Sand usage; high tech-corridor demand and robust granite quarry proximity.",
    ...buildCityRates({
      cementAdj: 1.04,
      steelAdj: 1.03,
      sandAdj: 1.38, // River sand heavily restricted; M-sand widely accepted
      mSandAdj: 1.12,
      brickAdj: 1.14,
      aacAdj: 1.06,
      aggregateAdj: 1.08,
      flooringAdj: 1.05,
      labourMason: 1080,
      labourHelper: 720,
      labourTrades: 1020,
      logisticsFactor: 1.04,
    }),
  },

  // 4. Chennai
  chennai: {
    id: "chennai",
    name: "Chennai",
    state: "Tamil Nadu",
    region: "South",
    tier: "metro",
    notes:
      "Coastal saline air requires anti-corrosion rebar and specialized exterior waterproofing.",
    ...buildCityRates({
      cementAdj: 1.01,
      steelAdj: 1.01,
      sandAdj: 1.25,
      mSandAdj: 1.06,
      brickAdj: 1.08,
      aacAdj: 1.02,
      aggregateAdj: 1.04,
      flooringAdj: 1.02,
      labourMason: 1020,
      labourHelper: 680,
      labourTrades: 960,
      logisticsFactor: 1.02,
    }),
  },

  // 5. Hyderabad
  hyderabad: {
    id: "hyderabad",
    name: "Hyderabad",
    state: "Telangana",
    region: "South",
    tier: "metro",
    notes:
      "Excellent access to Telangana/AP cement belts and local granite quarries; high construction efficiency.",
    ...buildCityRates({
      cementAdj: 0.95, // Direct proximity to Nalgonda cement cluster
      steelAdj: 0.98,
      sandAdj: 0.94,
      mSandAdj: 0.92,
      brickAdj: 0.96,
      aacAdj: 0.95,
      aggregateAdj: 0.92,
      flooringAdj: 0.96,
      labourMason: 980,
      labourHelper: 640,
      labourTrades: 920,
      logisticsFactor: 0.98,
    }),
  },

  // 6. Pune
  pune: {
    id: "pune",
    name: "Pune",
    state: "Maharashtra",
    region: "West",
    tier: "metro",
    notes:
      "Close to western ghats stone basalt quarries; competitive labour and strong AAC adoption.",
    ...buildCityRates({
      cementAdj: 1.03,
      steelAdj: 1.02,
      sandAdj: 1.18,
      mSandAdj: 1.08,
      brickAdj: 1.06,
      aacAdj: 1.02,
      aggregateAdj: 1.04,
      flooringAdj: 1.03,
      labourMason: 1020,
      labourHelper: 680,
      labourTrades: 960,
      logisticsFactor: 1.02,
    }),
  },

  // 7. Kolkata
  kolkata: {
    id: "kolkata",
    name: "Kolkata",
    state: "West Bengal",
    region: "East",
    tier: "metro",
    notes:
      "Alluvial soil often requires pile foundations or deep strap beams; competitive labour supply.",
    ...buildCityRates({
      cementAdj: 0.96,
      steelAdj: 0.97, // Proximity to Durgapur and Jamshedpur steel plants
      sandAdj: 0.88,
      mSandAdj: 0.92,
      brickAdj: 0.94,
      aacAdj: 0.98,
      aggregateAdj: 1.08, // Stones brought from Pakur
      flooringAdj: 0.98,
      labourMason: 880,
      labourHelper: 580,
      labourTrades: 820,
      logisticsFactor: 0.97,
    }),
  },

  // 8. Ahmedabad
  ahmedabad: {
    id: "ahmedabad",
    name: "Ahmedabad",
    state: "Gujarat",
    region: "West",
    tier: "metro",
    notes:
      "Direct gateway to Morbi ceramic tile cluster; lowest tile and stone transport overheads.",
    ...buildCityRates({
      cementAdj: 0.97,
      steelAdj: 0.98,
      sandAdj: 0.92,
      mSandAdj: 0.94,
      brickAdj: 0.92,
      aacAdj: 0.94,
      aggregateAdj: 0.94,
      flooringAdj: 0.88, // Unmatched tile affordability
      labourMason: 940,
      labourHelper: 620,
      labourTrades: 880,
      logisticsFactor: 0.96,
    }),
  },

  // 9. Jaipur
  jaipur: {
    id: "jaipur",
    name: "Jaipur",
    state: "Rajasthan",
    region: "North",
    tier: "tier2",
    notes:
      "Heart of Rajasthan stone, marble and sandstone craft; abundant natural sand and stone aggregate.",
    ...buildCityRates({
      cementAdj: 0.94, // Proximity to Chittorgarh/Beawar cement factories
      steelAdj: 0.99,
      sandAdj: 0.86,
      mSandAdj: 0.9,
      brickAdj: 0.92,
      aacAdj: 0.95,
      aggregateAdj: 0.88,
      flooringAdj: 0.89,
      labourMason: 920,
      labourHelper: 600,
      labourTrades: 860,
      logisticsFactor: 0.95,
    }),
  },

  // 10. Surat
  surat: {
    id: "surat",
    name: "Surat",
    state: "Gujarat",
    region: "West",
    tier: "tier2",
    notes:
      "Thriving coastal industrial city with rapid development and low Morbi tile transit rates.",
    ...buildCityRates({
      cementAdj: 0.98,
      steelAdj: 0.98,
      sandAdj: 0.94,
      mSandAdj: 0.95,
      brickAdj: 0.94,
      aacAdj: 0.95,
      aggregateAdj: 0.95,
      flooringAdj: 0.9,
      labourMason: 950,
      labourHelper: 630,
      labourTrades: 890,
      logisticsFactor: 0.97,
    }),
  },

  // 11. Lucknow
  lucknow: {
    id: "lucknow",
    name: "Lucknow",
    state: "Uttar Pradesh",
    region: "North",
    tier: "tier2",
    notes:
      "High red-brick kiln concentration across Awadh plains; dependable skilled bricklaying artisans.",
    ...buildCityRates({
      cementAdj: 0.98,
      steelAdj: 1.01,
      sandAdj: 0.96,
      mSandAdj: 0.98,
      brickAdj: 0.92,
      aacAdj: 0.98,
      aggregateAdj: 1.08,
      flooringAdj: 0.98,
      labourMason: 880,
      labourHelper: 560,
      labourTrades: 820,
      logisticsFactor: 0.98,
    }),
  },

  // 12. Kanpur
  kanpur: {
    id: "kanpur",
    name: "Kanpur",
    state: "Uttar Pradesh",
    region: "North",
    tier: "tier2",
    notes:
      "Industrial powerhouse of central UP with ready supply of building hardware and masonry bricks.",
    ...buildCityRates({
      cementAdj: 0.97,
      steelAdj: 1.01,
      sandAdj: 0.95,
      mSandAdj: 0.97,
      brickAdj: 0.9,
      aacAdj: 0.98,
      aggregateAdj: 1.06,
      flooringAdj: 0.97,
      labourMason: 870,
      labourHelper: 550,
      labourTrades: 810,
      logisticsFactor: 0.97,
    }),
  },

  // 13. Nagpur
  nagpur: {
    id: "nagpur",
    name: "Nagpur",
    state: "Maharashtra",
    region: "Central",
    tier: "tier2",
    notes:
      "Geographical center of India with excellent logistics connectivity and Vidarbha cement clusters.",
    ...buildCityRates({
      cementAdj: 0.96,
      steelAdj: 0.99,
      sandAdj: 0.92,
      mSandAdj: 0.94,
      brickAdj: 0.94,
      aacAdj: 0.96,
      aggregateAdj: 0.92,
      flooringAdj: 0.98,
      labourMason: 920,
      labourHelper: 600,
      labourTrades: 860,
      logisticsFactor: 0.97,
    }),
  },

  // 14. Indore
  indore: {
    id: "indore",
    name: "Indore",
    state: "Madhya Pradesh",
    region: "Central",
    tier: "tier2",
    notes:
      "Cleanest city in India with strict construction debris disposal laws and high quality standards.",
    ...buildCityRates({
      cementAdj: 0.97,
      steelAdj: 0.99,
      sandAdj: 0.92,
      mSandAdj: 0.95,
      brickAdj: 0.92,
      aacAdj: 0.95,
      aggregateAdj: 0.94,
      flooringAdj: 0.96,
      labourMason: 920,
      labourHelper: 600,
      labourTrades: 860,
      logisticsFactor: 0.96,
    }),
  },

  // 15. Bhopal
  bhopal: {
    id: "bhopal",
    name: "Bhopal",
    state: "Madhya Pradesh",
    region: "Central",
    tier: "tier2",
    notes:
      "Hilly lake-city terrain requires careful foundation terracing and rock excavation checks.",
    ...buildCityRates({
      cementAdj: 0.96,
      steelAdj: 0.99,
      sandAdj: 0.93,
      mSandAdj: 0.95,
      brickAdj: 0.93,
      aacAdj: 0.96,
      aggregateAdj: 0.93,
      flooringAdj: 0.96,
      labourMason: 910,
      labourHelper: 590,
      labourTrades: 850,
      logisticsFactor: 0.96,
    }),
  },

  // 16. Patna
  patna: {
    id: "patna",
    name: "Patna",
    state: "Bihar",
    region: "East",
    tier: "tier2",
    notes:
      "River sand from Sone river basin has legendary masonry bonding strength; soft Gangetic alluvium.",
    ...buildCityRates({
      cementAdj: 0.98,
      steelAdj: 1.02,
      sandAdj: 0.9,
      mSandAdj: 0.95,
      brickAdj: 0.92,
      aacAdj: 1.02,
      aggregateAdj: 1.15, // Coarse stone aggregates brought from Jharkhand
      flooringAdj: 1.02,
      labourMason: 860,
      labourHelper: 550,
      labourTrades: 800,
      logisticsFactor: 0.98,
    }),
  },

  // 17. Vadodara
  vadodara: {
    id: "vadodara",
    name: "Vadodara",
    state: "Gujarat",
    region: "West",
    tier: "tier2",
    notes: "Cultural capital of Gujarat with steady suburban residential plotted layouts.",
    ...buildCityRates({
      cementAdj: 0.97,
      steelAdj: 0.98,
      sandAdj: 0.92,
      mSandAdj: 0.94,
      brickAdj: 0.94,
      aacAdj: 0.95,
      aggregateAdj: 0.94,
      flooringAdj: 0.9,
      labourMason: 930,
      labourHelper: 610,
      labourTrades: 870,
      logisticsFactor: 0.96,
    }),
  },

  // 18. Coimbatore
  coimbatore: {
    id: "coimbatore",
    name: "Coimbatore",
    state: "Tamil Nadu",
    region: "South",
    tier: "tier2",
    notes:
      "Engineering hub with superior M-sand manufacturing units and high-tensile cement supplies.",
    ...buildCityRates({
      cementAdj: 0.99,
      steelAdj: 1.01,
      sandAdj: 1.16,
      mSandAdj: 0.98,
      brickAdj: 1.04,
      aacAdj: 0.98,
      aggregateAdj: 0.96,
      flooringAdj: 0.98,
      labourMason: 980,
      labourHelper: 650,
      labourTrades: 920,
      logisticsFactor: 0.99,
    }),
  },

  // 19. Kochi
  kochi: {
    id: "kochi",
    name: "Kochi",
    state: "Kerala",
    region: "South",
    tier: "tier2",
    notes:
      "High monsoon intensity mandates premium 2-coat waterproofing, sloped roofs, and highest skilled labour rates.",
    ...buildCityRates({
      cementAdj: 1.06,
      steelAdj: 1.04,
      sandAdj: 1.35,
      mSandAdj: 1.16,
      brickAdj: 1.15,
      aacAdj: 1.08,
      aggregateAdj: 1.14,
      flooringAdj: 1.08,
      labourMason: 1150,
      labourHelper: 780,
      labourTrades: 1080,
      logisticsFactor: 1.06,
    }),
  },

  // 20. Visakhapatnam
  visakhapatnam: {
    id: "visakhapatnam",
    name: "Visakhapatnam",
    state: "Andhra Pradesh",
    region: "South",
    tier: "tier2",
    notes:
      "Coastal city home to RINL (Vizag Steel) giving unparalleled access to primary structural steel.",
    ...buildCityRates({
      cementAdj: 0.96,
      steelAdj: 0.94, // Direct Vizag Steel local pricing advantage
      sandAdj: 0.96,
      mSandAdj: 0.95,
      brickAdj: 0.95,
      aacAdj: 0.96,
      aggregateAdj: 0.95,
      flooringAdj: 0.98,
      labourMason: 940,
      labourHelper: 610,
      labourTrades: 880,
      logisticsFactor: 0.97,
    }),
  },

  // 21. Vijayawada
  vijayawada: {
    id: "vijayawada",
    name: "Vijayawada",
    state: "Andhra Pradesh",
    region: "South",
    tier: "tier2",
    notes:
      "Located on Krishna river banks; exceptional masonry sand availability and nearby Jaggaiahpeta cement belt.",
    ...buildCityRates({
      cementAdj: 0.93,
      steelAdj: 0.96,
      sandAdj: 0.86,
      mSandAdj: 0.88,
      brickAdj: 0.9,
      aacAdj: 0.92,
      aggregateAdj: 0.9,
      flooringAdj: 0.95,
      labourMason: 920,
      labourHelper: 600,
      labourTrades: 860,
      logisticsFactor: 0.96,
    }),
  },

  // 22. Nashik
  nashik: {
    id: "nashik",
    name: "Nashik",
    state: "Maharashtra",
    region: "West",
    tier: "tier2",
    notes: "Pleasant climate, fast highway access to Mumbai-Pune, good local quarry stones.",
    ...buildCityRates({
      cementAdj: 1.01,
      steelAdj: 1.01,
      sandAdj: 1.12,
      mSandAdj: 1.04,
      brickAdj: 1.02,
      aacAdj: 1.01,
      aggregateAdj: 0.98,
      flooringAdj: 1.01,
      labourMason: 960,
      labourHelper: 630,
      labourTrades: 900,
      logisticsFactor: 0.99,
    }),
  },

  // 23. Aurangabad
  aurangabad: {
    id: "aurangabad",
    name: "Aurangabad",
    state: "Maharashtra",
    region: "West",
    tier: "tier3",
    notes: "Major Marathwada industrial center with growing residential gated projects.",
    ...buildCityRates({
      cementAdj: 0.99,
      steelAdj: 1.0,
      sandAdj: 1.05,
      mSandAdj: 1.01,
      brickAdj: 1.0,
      aacAdj: 0.99,
      aggregateAdj: 0.97,
      flooringAdj: 0.99,
      labourMason: 920,
      labourHelper: 600,
      labourTrades: 860,
      logisticsFactor: 0.98,
    }),
  },

  // 24. Rajkot
  rajkot: {
    id: "rajkot",
    name: "Rajkot",
    state: "Gujarat",
    region: "West",
    tier: "tier2",
    notes: "Hub of foundry and diesel engines; right next to Morbi tiles and Morbi sanitaryware.",
    ...buildCityRates({
      cementAdj: 0.96,
      steelAdj: 0.98,
      sandAdj: 0.92,
      mSandAdj: 0.94,
      brickAdj: 0.92,
      aacAdj: 0.94,
      aggregateAdj: 0.92,
      flooringAdj: 0.86, // Extremely competitive tiles
      labourMason: 930,
      labourHelper: 610,
      labourTrades: 870,
      logisticsFactor: 0.95,
    }),
  },

  // 25. Chandigarh
  chandigarh: {
    id: "chandigarh",
    name: "Chandigarh",
    state: "Punjab / Haryana",
    region: "North",
    tier: "tier2",
    notes:
      "Le Corbusier architectural heritage; strict architectural building bye-laws and zoning norms.",
    ...buildCityRates({
      cementAdj: 1.03,
      steelAdj: 1.02,
      sandAdj: 1.15,
      mSandAdj: 1.08,
      brickAdj: 1.08,
      aacAdj: 1.04,
      aggregateAdj: 1.06,
      flooringAdj: 1.03,
      labourMason: 1040,
      labourHelper: 680,
      labourTrades: 980,
      logisticsFactor: 1.03,
    }),
  },

  // 26. Ludhiana
  ludhiana: {
    id: "ludhiana",
    name: "Ludhiana",
    state: "Punjab",
    region: "North",
    tier: "tier2",
    notes:
      "Industrial capital of Punjab with ready availability of steel sections, bolts and fasteners.",
    ...buildCityRates({
      cementAdj: 1.01,
      steelAdj: 0.99, // Steel rolling mill hub (Mandi Gobindgarh proximity)
      sandAdj: 1.12,
      mSandAdj: 1.06,
      brickAdj: 1.04,
      aacAdj: 1.02,
      aggregateAdj: 1.06,
      flooringAdj: 1.01,
      labourMason: 980,
      labourHelper: 640,
      labourTrades: 920,
      logisticsFactor: 1.01,
    }),
  },

  // 27. Agra
  agra: {
    id: "agra",
    name: "Agra",
    state: "Uttar Pradesh",
    region: "North",
    tier: "tier2",
    notes: "Rich marble inlay tradition; high clay quality in the Yamuna river floodplains.",
    ...buildCityRates({
      cementAdj: 0.97,
      steelAdj: 1.01,
      sandAdj: 0.94,
      mSandAdj: 0.96,
      brickAdj: 0.9,
      aacAdj: 0.97,
      aggregateAdj: 1.04,
      flooringAdj: 0.97,
      labourMason: 890,
      labourHelper: 570,
      labourTrades: 830,
      logisticsFactor: 0.97,
    }),
  },

  // 28. Varanasi
  varanasi: {
    id: "varanasi",
    name: "Varanasi",
    state: "Uttar Pradesh",
    region: "North",
    tier: "tier2",
    notes:
      "Historic dense urban fabric; requires careful staging and small-vehicle materials transport.",
    ...buildCityRates({
      cementAdj: 0.98,
      steelAdj: 1.02,
      sandAdj: 0.94,
      mSandAdj: 0.96,
      brickAdj: 0.91,
      aacAdj: 0.99,
      aggregateAdj: 1.08,
      flooringAdj: 0.98,
      labourMason: 880,
      labourHelper: 560,
      labourTrades: 820,
      logisticsFactor: 0.98,
    }),
  },

  // 29. Meerut
  meerut: {
    id: "meerut",
    name: "Meerut",
    state: "Uttar Pradesh",
    region: "North",
    tier: "tier2",
    notes: "Connected by RapidX RRTS to Delhi NCR; rapid plotted villa and township growth.",
    ...buildCityRates({
      cementAdj: 0.99,
      steelAdj: 1.01,
      sandAdj: 1.02,
      mSandAdj: 1.01,
      brickAdj: 0.95,
      aacAdj: 0.99,
      aggregateAdj: 1.06,
      flooringAdj: 0.99,
      labourMason: 920,
      labourHelper: 600,
      labourTrades: 860,
      logisticsFactor: 0.99,
    }),
  },

  // 30. Mysuru
  mysuru: {
    id: "mysuru",
    name: "Mysuru",
    state: "Karnataka",
    region: "South",
    tier: "tier2",
    notes:
      "Heritage city with wide roads; easy access to Cauvery basin materials and Chamundi granite.",
    ...buildCityRates({
      cementAdj: 1.01,
      steelAdj: 1.02,
      sandAdj: 1.25,
      mSandAdj: 1.05,
      brickAdj: 1.06,
      aacAdj: 1.03,
      aggregateAdj: 1.02,
      flooringAdj: 1.01,
      labourMason: 1010,
      labourHelper: 670,
      labourTrades: 950,
      logisticsFactor: 1.01,
    }),
  },

  // 31. Mangalore
  mangalore: {
    id: "mangalore",
    name: "Mangalore",
    state: "Karnataka",
    region: "South",
    tier: "tier2",
    notes:
      "Coastal high rainfall port city; home to original Mangalore clay tiles and laterite stone.",
    ...buildCityRates({
      cementAdj: 1.03,
      steelAdj: 1.02,
      sandAdj: 1.28,
      mSandAdj: 1.09,
      brickAdj: 1.08,
      aacAdj: 1.05,
      aggregateAdj: 1.05,
      flooringAdj: 1.03,
      labourMason: 1040,
      labourHelper: 700,
      labourTrades: 980,
      logisticsFactor: 1.03,
    }),
  },

  // 32. Thiruvananthapuram
  thiruvananthapuram: {
    id: "thiruvananthapuram",
    name: "Thiruvananthapuram",
    state: "Kerala",
    region: "South",
    tier: "tier2",
    notes:
      "Hilly seaside capital of Kerala; high waterproofing requirement and strong trade union daily wages.",
    ...buildCityRates({
      cementAdj: 1.05,
      steelAdj: 1.04,
      sandAdj: 1.32,
      mSandAdj: 1.15,
      brickAdj: 1.14,
      aacAdj: 1.07,
      aggregateAdj: 1.12,
      flooringAdj: 1.06,
      labourMason: 1140,
      labourHelper: 760,
      labourTrades: 1060,
      logisticsFactor: 1.05,
    }),
  },

  // 33. Bhubaneswar
  bhubaneswar: {
    id: "bhubaneswar",
    name: "Bhubaneswar",
    state: "Odisha",
    region: "East",
    tier: "tier2",
    notes:
      "Direct access to Odisha iron ore and steel corridors (Rourkela/Kalinganagar); smart city planning.",
    ...buildCityRates({
      cementAdj: 0.95,
      steelAdj: 0.95, // Exceptional steel availability
      sandAdj: 0.88,
      mSandAdj: 0.92,
      brickAdj: 0.92,
      aacAdj: 0.96,
      aggregateAdj: 0.94,
      flooringAdj: 0.98,
      labourMason: 890,
      labourHelper: 580,
      labourTrades: 830,
      logisticsFactor: 0.97,
    }),
  },

  // 34. Guwahati
  guwahati: {
    id: "guwahati",
    name: "Guwahati",
    state: "Assam",
    region: "East",
    tier: "tier2",
    notes:
      "High seismic Zone V requirement: mandatory ductile detailing (Fe500D) and specialized hill foundation columns.",
    ...buildCityRates({
      cementAdj: 1.08, // Transit through chicken-neck corridor
      steelAdj: 1.08,
      sandAdj: 0.98,
      mSandAdj: 1.02,
      brickAdj: 1.06,
      aacAdj: 1.1,
      aggregateAdj: 1.06,
      flooringAdj: 1.1,
      labourMason: 950,
      labourHelper: 640,
      labourTrades: 900,
      logisticsFactor: 1.08,
    }),
  },

  // 35. Ranchi
  ranchi: {
    id: "ranchi",
    name: "Ranchi",
    state: "Jharkhand",
    region: "East",
    tier: "tier2",
    notes:
      "Proximity to Bokaro and Jamshedpur steel belts; hard rock plateau gives exceptional foundation bearing capacity.",
    ...buildCityRates({
      cementAdj: 0.96,
      steelAdj: 0.96,
      sandAdj: 0.9,
      mSandAdj: 0.92,
      brickAdj: 0.92,
      aacAdj: 0.97,
      aggregateAdj: 0.92,
      flooringAdj: 0.98,
      labourMason: 880,
      labourHelper: 570,
      labourTrades: 820,
      logisticsFactor: 0.97,
    }),
  },

  // 36. Raipur
  raipur: {
    id: "raipur",
    name: "Raipur",
    state: "Chhattisgarh",
    region: "Central",
    tier: "tier2",
    notes:
      "Heart of India's sponge iron and cement belt (Bhilai steel plant); outstanding bulk material rates.",
    ...buildCityRates({
      cementAdj: 0.92, // Lowest raw cement in central India
      steelAdj: 0.93, // Bhilai steel proximity
      sandAdj: 0.88,
      mSandAdj: 0.9,
      brickAdj: 0.9,
      aacAdj: 0.92,
      aggregateAdj: 0.89,
      flooringAdj: 0.95,
      labourMason: 890,
      labourHelper: 580,
      labourTrades: 830,
      logisticsFactor: 0.95,
    }),
  },

  // 37. Dehradun
  dehradun: {
    id: "dehradun",
    name: "Dehradun",
    state: "Uttarakhand",
    region: "North",
    tier: "tier2",
    notes:
      "Doan valley seismic Zone IV; strict slope building regulations and hillside drainage channels.",
    ...buildCityRates({
      cementAdj: 1.04,
      steelAdj: 1.03,
      sandAdj: 1.08,
      mSandAdj: 1.06,
      brickAdj: 1.06,
      aacAdj: 1.05,
      aggregateAdj: 1.02,
      flooringAdj: 1.04,
      labourMason: 980,
      labourHelper: 650,
      labourTrades: 920,
      logisticsFactor: 1.04,
    }),
  },

  // 38. Amritsar
  amritsar: {
    id: "amritsar",
    name: "Amritsar",
    state: "Punjab",
    region: "North",
    tier: "tier2",
    notes:
      "Robust residential brick masonry and wide residential avenues with high exterior elevation emphasis.",
    ...buildCityRates({
      cementAdj: 1.02,
      steelAdj: 1.01,
      sandAdj: 1.14,
      mSandAdj: 1.08,
      brickAdj: 1.04,
      aacAdj: 1.03,
      aggregateAdj: 1.07,
      flooringAdj: 1.02,
      labourMason: 970,
      labourHelper: 640,
      labourTrades: 910,
      logisticsFactor: 1.02,
    }),
  },

  // 39. Jodhpur
  jodhpur: {
    id: "jodhpur",
    name: "Jodhpur",
    state: "Rajasthan",
    region: "North",
    tier: "tier2",
    notes:
      "Home to iconic Jodhpur pink and yellow sandstone, marble carving and lime mortar craftsmanship.",
    ...buildCityRates({
      cementAdj: 0.95,
      steelAdj: 0.99,
      sandAdj: 0.85,
      mSandAdj: 0.89,
      brickAdj: 0.91,
      aacAdj: 0.94,
      aggregateAdj: 0.88,
      flooringAdj: 0.89,
      labourMason: 910,
      labourHelper: 600,
      labourTrades: 850,
      logisticsFactor: 0.95,
    }),
  },

  // 40. Madurai
  madurai: {
    id: "madurai",
    name: "Madurai",
    state: "Tamil Nadu",
    region: "South",
    tier: "tier2",
    notes:
      "Historic temple city with excellent stone artisan workforce and southern quarry linkages.",
    ...buildCityRates({
      cementAdj: 0.98,
      steelAdj: 1.01,
      sandAdj: 1.18,
      mSandAdj: 1.01,
      brickAdj: 1.02,
      aacAdj: 0.99,
      aggregateAdj: 0.98,
      flooringAdj: 0.99,
      labourMason: 960,
      labourHelper: 630,
      labourTrades: 900,
      logisticsFactor: 0.99,
    }),
  },

  // 41. Tiruchirappalli
  tiruchirappalli: {
    id: "tiruchirappalli",
    name: "Tiruchirappalli",
    state: "Tamil Nadu",
    region: "South",
    tier: "tier2",
    notes: "Central Tamil Nadu hub (Trichy) with Cauvery river sand, Dalmiapuram cement proximity.",
    ...buildCityRates({
      cementAdj: 0.97,
      steelAdj: 1.01,
      sandAdj: 1.15,
      mSandAdj: 0.99,
      brickAdj: 1.01,
      aacAdj: 0.98,
      aggregateAdj: 0.97,
      flooringAdj: 0.98,
      labourMason: 950,
      labourHelper: 620,
      labourTrades: 890,
      logisticsFactor: 0.98,
    }),
  },

  // 42. Salem
  salem: {
    id: "salem",
    name: "Salem",
    state: "Tamil Nadu",
    region: "South",
    tier: "tier2",
    notes: "Steel City of Tamil Nadu with Salem Steel Plant and nearby Namakkal transport fleets.",
    ...buildCityRates({
      cementAdj: 0.97,
      steelAdj: 0.98,
      sandAdj: 1.16,
      mSandAdj: 0.98,
      brickAdj: 1.01,
      aacAdj: 0.97,
      aggregateAdj: 0.96,
      flooringAdj: 0.98,
      labourMason: 940,
      labourHelper: 620,
      labourTrades: 880,
      logisticsFactor: 0.98,
    }),
  },

  // 43. Tirupati
  tirupati: {
    id: "tirupati",
    name: "Tirupati",
    state: "Andhra Pradesh",
    region: "South",
    tier: "tier2",
    notes:
      "Rapidly expanding temple smart-city with quick road transit from Chennai steel and cement hubs.",
    ...buildCityRates({
      cementAdj: 0.97,
      steelAdj: 0.99,
      sandAdj: 1.02,
      mSandAdj: 0.96,
      brickAdj: 0.96,
      aacAdj: 0.96,
      aggregateAdj: 0.96,
      flooringAdj: 0.98,
      labourMason: 940,
      labourHelper: 610,
      labourTrades: 880,
      logisticsFactor: 0.98,
    }),
  },

  // 44. Nellore
  nellore: {
    id: "nellore",
    name: "Nellore",
    state: "Andhra Pradesh",
    region: "South",
    tier: "tier2",
    notes:
      "Coastal city on Pennar river basin with great sand access and NH16 corridor connectivity.",
    ...buildCityRates({
      cementAdj: 0.96,
      steelAdj: 0.99,
      sandAdj: 0.91,
      mSandAdj: 0.93,
      brickAdj: 0.94,
      aacAdj: 0.95,
      aggregateAdj: 0.95,
      flooringAdj: 0.97,
      labourMason: 920,
      labourHelper: 600,
      labourTrades: 860,
      logisticsFactor: 0.97,
    }),
  },

  // 45. Warangal
  warangal: {
    id: "warangal",
    name: "Warangal",
    state: "Telangana",
    region: "South",
    tier: "tier2",
    notes:
      "Second largest city of Telangana with direct freight connectivity to Hyderabad cement plants.",
    ...buildCityRates({
      cementAdj: 0.95,
      steelAdj: 0.98,
      sandAdj: 0.92,
      mSandAdj: 0.91,
      brickAdj: 0.94,
      aacAdj: 0.95,
      aggregateAdj: 0.91,
      flooringAdj: 0.96,
      labourMason: 930,
      labourHelper: 610,
      labourTrades: 870,
      logisticsFactor: 0.97,
    }),
  },

  // 46. Guntur
  guntur: {
    id: "guntur",
    name: "Guntur",
    state: "Andhra Pradesh",
    region: "South",
    tier: "tier2",
    notes:
      "Core of Amaravati capital region; direct neighbor to Palnadu limestone quarries and major cement plants.",
    ...buildCityRates({
      cementAdj: 0.92, // Major cement manufacturing belt
      steelAdj: 0.96,
      sandAdj: 0.85, // Krishna river basin sand
      mSandAdj: 0.88,
      brickAdj: 0.88, // Guntur red clay bricks
      aacAdj: 0.91,
      aggregateAdj: 0.88,
      flooringAdj: 0.94,
      labourMason: 910,
      labourHelper: 590,
      labourTrades: 850,
      logisticsFactor: 0.95,
    }),
  },

  // 47. Other City (Fallback)
  other_city: {
    id: "other_city",
    name: "Other City",
    state: "All India Baseline",
    region: "Central",
    tier: "tier3",
    isOtherCity: true,
    notes:
      "Approximate Regional Baseline — verify rates with local suppliers before commencing construction.",
    ...buildCityRates({
      cementAdj: 1.0,
      steelAdj: 1.0,
      sandAdj: 1.0,
      mSandAdj: 1.0,
      brickAdj: 1.0,
      aacAdj: 1.0,
      aggregateAdj: 1.0,
      flooringAdj: 1.0,
      labourMason: 950,
      labourHelper: 620,
      labourTrades: 880,
      logisticsFactor: 1.0,
    }),
  },
};

/** List of all supported cities for clean UI selector */
export const MAJOR_CITIES_LIST: Array<{ id: string; name: string; state: string; region: string }> =
  [
    { id: "mumbai", name: "Mumbai", state: "Maharashtra", region: "West" },
    { id: "delhi", name: "Delhi", state: "Delhi NCR", region: "North" },
    { id: "bengaluru", name: "Bengaluru", state: "Karnataka", region: "South" },
    { id: "chennai", name: "Chennai", state: "Tamil Nadu", region: "South" },
    { id: "hyderabad", name: "Hyderabad", state: "Telangana", region: "South" },
    { id: "pune", name: "Pune", state: "Maharashtra", region: "West" },
    { id: "kolkata", name: "Kolkata", state: "West Bengal", region: "East" },
    { id: "ahmedabad", name: "Ahmedabad", state: "Gujarat", region: "West" },
    { id: "jaipur", name: "Jaipur", state: "Rajasthan", region: "North" },
    { id: "surat", name: "Surat", state: "Gujarat", region: "West" },
    { id: "lucknow", name: "Lucknow", state: "Uttar Pradesh", region: "North" },
    { id: "kanpur", name: "Kanpur", state: "Uttar Pradesh", region: "North" },
    { id: "nagpur", name: "Nagpur", state: "Maharashtra", region: "Central" },
    { id: "indore", name: "Indore", state: "Madhya Pradesh", region: "Central" },
    { id: "bhopal", name: "Bhopal", state: "Madhya Pradesh", region: "Central" },
    { id: "patna", name: "Patna", state: "Bihar", region: "East" },
    { id: "vadodara", name: "Vadodara", state: "Gujarat", region: "West" },
    { id: "coimbatore", name: "Coimbatore", state: "Tamil Nadu", region: "South" },
    { id: "kochi", name: "Kochi", state: "Kerala", region: "South" },
    { id: "visakhapatnam", name: "Visakhapatnam", state: "Andhra Pradesh", region: "South" },
    { id: "vijayawada", name: "Vijayawada", state: "Andhra Pradesh", region: "South" },
    { id: "nashik", name: "Nashik", state: "Maharashtra", region: "West" },
    { id: "aurangabad", name: "Aurangabad", state: "Maharashtra", region: "West" },
    { id: "rajkot", name: "Rajkot", state: "Gujarat", region: "West" },
    { id: "chandigarh", name: "Chandigarh", state: "Punjab / Haryana", region: "North" },
    { id: "ludhiana", name: "Ludhiana", state: "Punjab", region: "North" },
    { id: "agra", name: "Agra", state: "Uttar Pradesh", region: "North" },
    { id: "varanasi", name: "Varanasi", state: "Uttar Pradesh", region: "North" },
    { id: "meerut", name: "Meerut", state: "Uttar Pradesh", region: "North" },
    { id: "mysuru", name: "Mysuru", state: "Karnataka", region: "South" },
    { id: "mangalore", name: "Mangalore", state: "Karnataka", region: "South" },
    { id: "thiruvananthapuram", name: "Thiruvananthapuram", state: "Kerala", region: "South" },
    { id: "bhubaneswar", name: "Bhubaneswar", state: "Odisha", region: "East" },
    { id: "guwahati", name: "Guwahati", state: "Assam", region: "East" },
    { id: "ranchi", name: "Ranchi", state: "Jharkhand", region: "East" },
    { id: "raipur", name: "Raipur", state: "Chhattisgarh", region: "Central" },
    { id: "dehradun", name: "Dehradun", state: "Uttarakhand", region: "North" },
    { id: "amritsar", name: "Amritsar", state: "Punjab", region: "North" },
    { id: "jodhpur", name: "Jodhpur", state: "Rajasthan", region: "North" },
    { id: "madurai", name: "Madurai", state: "Tamil Nadu", region: "South" },
    { id: "tiruchirappalli", name: "Tiruchirappalli", state: "Tamil Nadu", region: "South" },
    { id: "salem", name: "Salem", state: "Tamil Nadu", region: "South" },
    { id: "tirupati", name: "Tirupati", state: "Andhra Pradesh", region: "South" },
    { id: "nellore", name: "Nellore", state: "Andhra Pradesh", region: "South" },
    { id: "warangal", name: "Warangal", state: "Telangana", region: "South" },
    { id: "guntur", name: "Guntur", state: "Andhra Pradesh", region: "South" },
    { id: "other_city", name: "Other City", state: "All India", region: "Baseline" },
  ];

/**
 * Resolves the city configuration based on ID or text match.
 * Falls back to "other_city" if unrecognized, with explicit approximate labeling.
 */
export function getCityConstructionProfile(cityQuery: string | undefined | null): {
  profile: CityProfile;
  isApproximate: boolean;
  resolvedCityName: string;
} {
  if (!cityQuery) {
    return {
      profile: INDIA_CITIES_RATES.other_city,
      isApproximate: true,
      resolvedCityName: "Other City (National Baseline)",
    };
  }

  const clean = String(cityQuery).toLowerCase().trim();

  // 1. Direct ID match
  if (INDIA_CITIES_RATES[clean]) {
    const p = INDIA_CITIES_RATES[clean];
    return {
      profile: p,
      isApproximate: Boolean(p.isOtherCity),
      resolvedCityName: p.name,
    };
  }

  // 2. City name prefix or includes match
  for (const [key, profile] of Object.entries(INDIA_CITIES_RATES)) {
    if (
      clean === profile.name.toLowerCase() ||
      clean.includes(profile.name.toLowerCase()) ||
      profile.name.toLowerCase().includes(clean)
    ) {
      return {
        profile,
        isApproximate: Boolean(profile.isOtherCity),
        resolvedCityName: profile.name,
      };
    }
  }

  // 3. Match from existing location-data ID patterns (e.g. "hyderabad-ts", "mumbai-mh")
  for (const [key, profile] of Object.entries(INDIA_CITIES_RATES)) {
    if (clean.startsWith(key)) {
      return {
        profile,
        isApproximate: false,
        resolvedCityName: profile.name,
      };
    }
  }

  // 4. Fallback to "Other City"
  return {
    profile: INDIA_CITIES_RATES.other_city,
    isApproximate: true,
    resolvedCityName: "Other City (Regional Baseline)",
  };
}

// ---------------------------------------------------------------------------
// 16-TRADE TRANSPARENT BREAKDOWN ITEM INTERFACE
// ---------------------------------------------------------------------------

export interface TradeBreakdownLineItem {
  id: string;
  tradeName: string;
  description: string;
  quantity: number;
  unit: string;
  unitRate: number;
  estimatedCost: number;
  specificationTag: string;
  rateSource: string;
}

export interface CityCostEngineOutput {
  city: string;
  state: string;
  isApproximate: boolean;
  qualityTier: string;
  builtUpArea: number;
  floors: number;

  // Granular Material Quantities
  quantities: {
    cementBags: number;
    steelTonnes: number;
    steelKg: number;
    sandM3: number;
    sandCuft: number;
    aggregateM3: number;
    aggregateCuft: number;
    brickPieces: number;
    flooringSqft: number;
    wallTilesSqft: number;
    paintLitres: number;
    doorsPieces: number;
    windowsSqft: number;
    electricalMetres: number;
    electricalPoints: number;
    plumbingMetres: number;
    sanitaryPieces: number;
    waterproofingSqft: number;
    falseCeilingSqft: number;
    kitchenRunningFt: number;
    totalLabourDays: number;
  };

  // 5-Pillar Core Cost Equation (Section 7)
  costEquation: {
    materialCost: number;
    labourCost: number;
    selectedFeatureCost: number;
    selectedSpecificationCost: number;
    locationLogisticsCost: number;
    subtotal: number;
    contingencyCost: number; // 4% statutory/site supervision buffer
    estimatedConstructionCost: number;
    effectiveCostPerSqft: number;
  };

  // 16-Trade Transparent Breakdown (Section 9)
  tradeBreakdown: TradeBreakdownLineItem[];

  // Transparent Labels & Disclaimers (Section 6, 11)
  labels: {
    rateDatabaseNotice: string;
    rateTypeNotice: string;
    preliminaryNotice: string;
    marketFluctuationNotice: string;
  };
}

/**
 * DYNAMIC CITY-WISE COST & QUANTITY ENGINE
 *
 * Implements:
 * Material Cost + Labour Cost + Selected Feature Cost + Selected Specification Cost + Location/Logistics Cost
 * = Estimated Construction Cost
 */
export function calculateCityConstructionEstimate(params: {
  builtUpArea: number;
  builtUpAreaPerFloor?: number;
  floors: number;
  cityIdOrName: string;
  qualityTier: "economy" | "standard" | "premium" | "luxury";
  bedrooms?: number;
  bathrooms?: number;
  kitchens?: number;
  hasModularKitchen?: boolean;
  hasFalseCeiling?: boolean;
  hasSolar?: boolean;
  hasBorewell?: boolean;
  hasWaterTank?: boolean;
  hasCompoundWall?: boolean;
  compoundWallLength?: number;
  hasMainGate?: boolean;
  hasLift?: boolean;
  staircaseCount?: number;
  // User custom specification overrides
  specOverrides?: {
    cement?: "opc" | "ppc" | "premium";
    steel?: "fe415" | "fe500" | "fe500d";
    sand?: "riverSand" | "mSand" | "plasteringSand";
    bricks?: "redClay" | "flyAsh" | "aacBlock";
    flooring?: "ceramic" | "vitrified" | "granite" | "marble";
    paint?: "economy" | "standard" | "premium";
    doors?: "flush" | "hardwood" | "premiumTeak";
    windows?: "aluminium" | "upvc" | "premiumSystem";
    sanitary?: "economy" | "standard" | "premium";
    electrical?: "economyFr" | "standardFrls" | "premiumZeroHalogen";
    plumbing?: "economyPvcCpvc" | "standardCpvc" | "premiumDual";
  };
}): CityCostEngineOutput {
  const {
    builtUpArea,
    floors,
    cityIdOrName,
    qualityTier = "standard",
    bedrooms = Math.max(1, Math.round(builtUpArea / 500)),
    bathrooms = Math.max(1, Math.round(bedrooms * 0.9)),
    kitchens = 1,
    hasModularKitchen = false,
    hasFalseCeiling = false,
    hasSolar = false,
    hasBorewell = false,
    hasWaterTank = true,
    hasCompoundWall = false,
    compoundWallLength = 0,
    hasMainGate = false,
    hasLift = false,
    staircaseCount = Math.max(0, floors - 1),
    specOverrides = {},
  } = params;

  const { profile, isApproximate, resolvedCityName } = getCityConstructionProfile(cityIdOrName);
  const cityRates = profile.rates;
  const labourRates = profile.labourRates;
  const builtUpPerFloor =
    params.builtUpAreaPerFloor || Math.round(builtUpArea / Math.max(1, floors));

  // Determine active specifications based on Quality Tier + Overrides
  const activeCementSpec =
    specOverrides.cement ||
    (qualityTier === "economy" ? "ppc" : qualityTier === "luxury" ? "premium" : "opc");

  const activeSteelSpec =
    specOverrides.steel ||
    (qualityTier === "economy" ? "fe415" : qualityTier === "luxury" ? "fe500d" : "fe500");

  const activeSandSpec = specOverrides.sand || (qualityTier === "economy" ? "mSand" : "mSand"); // M-sand standard across India

  const activeBrickSpec =
    specOverrides.bricks ||
    (qualityTier === "economy" ? "flyAsh" : qualityTier === "luxury" ? "aacBlock" : "redClay");

  const activeFlooringSpec =
    specOverrides.flooring ||
    (qualityTier === "economy"
      ? "ceramic"
      : qualityTier === "luxury"
        ? "marble"
        : qualityTier === "premium"
          ? "granite"
          : "vitrified");

  const activePaintSpec =
    specOverrides.paint ||
    (qualityTier === "economy" ? "economy" : qualityTier === "luxury" ? "premium" : "standard");

  const activeDoorsSpec =
    specOverrides.doors ||
    (qualityTier === "economy" ? "flush" : qualityTier === "luxury" ? "premiumTeak" : "hardwood");

  const activeWindowsSpec =
    specOverrides.windows ||
    (qualityTier === "economy" ? "aluminium" : qualityTier === "luxury" ? "premiumSystem" : "upvc");

  const activeSanitarySpec =
    specOverrides.sanitary ||
    (qualityTier === "economy" ? "economy" : qualityTier === "luxury" ? "premium" : "standard");

  const activeElectricalSpec =
    specOverrides.electrical ||
    (qualityTier === "economy"
      ? "economyFr"
      : qualityTier === "luxury"
        ? "premiumZeroHalogen"
        : "standardFrls");

  const activePlumbingSpec =
    specOverrides.plumbing ||
    (qualityTier === "economy"
      ? "economyPvcCpvc"
      : qualityTier === "luxury"
        ? "premiumDual"
        : "standardCpvc");

  // -------------------------------------------------------------------------
  // 1. QUANTITY ESTIMATION (Realistic Indian Structural Design & CPWD Norms)
  // -------------------------------------------------------------------------

  // Structural load increases slightly per floor due to column dimensions
  const floorFactor = 1 + (floors - 1) * 0.035;

  // Cement: 0.42 bags per sq.ft (RCC frame, slab, masonry & plaster)
  const cementBags = Math.round(builtUpArea * 0.42 * floorFactor);

  // Steel: 3.9 kg per sq.ft (Columns, beams, lintels, roof slabs, footings)
  const steelKg = Math.round(builtUpArea * 3.9 * floorFactor);
  const steelTonnes = Math.round((steelKg / 1000) * 100) / 100;

  // Sand: 1.8 cu.ft per sq.ft (51 cu.m per 1000 sq.ft)
  const sandCuft = Math.round(builtUpArea * 1.8);
  const sandM3 = Math.round((sandCuft / 35.315) * 10) / 10;

  // Aggregate (20mm & 10mm): 1.35 cu.ft per sq.ft
  const aggregateCuft = Math.round(builtUpArea * 1.35);
  const aggregateM3 = Math.round((aggregateCuft / 35.315) * 10) / 10;

  // Bricks / Blocks:
  // If Red clay / Fly ash: ~19 pieces per sq.ft
  // If AAC Blocks: ~3.9 pieces per sq.ft (due to 600x200x150mm volume)
  const isAac = activeBrickSpec === "aacBlock";
  const brickPieces = isAac ? Math.round(builtUpArea * 3.9) : Math.round(builtUpArea * 19.5);

  // Flooring: Carpet area ~78% of built-up area
  const flooringSqft = Math.round(builtUpArea * 0.78);

  // Wall Tiles: ~75 sq.ft per bathroom + kitchen dado ~60 sq.ft
  const wallTilesSqft = Math.round(bathrooms * 75 + kitchens * 60);

  // Paint: ~0.16 litres per sq.ft (wall putty + primer + 2 coats emulsion)
  const paintLitres = Math.round(builtUpArea * 0.16);

  // Doors: 1 Main Door + 1 per bedroom + 1 per bathroom + 1 kitchen/balcony
  const doorsPieces = Math.max(4, 1 + bedrooms + bathrooms + Math.max(1, floors));

  // Windows: ~11% of built-up area
  const windowsSqft = Math.round(builtUpArea * 0.11);

  // Electrical:
  // Points: ~18 points per bedroom + ~12 per bathroom/kitchen + common ~25
  const electricalPoints = Math.round(bedrooms * 18 + bathrooms * 6 + kitchens * 10 + 25 * floors);
  const electricalMetres = Math.round(builtUpArea * 4.4);

  // Plumbing: ~1.4 metres per sq.ft of wet pipe run
  const plumbingMetres = Math.round(builtUpArea * 1.4);

  // Sanitary Fixtures: ~4 fixtures per bathroom (EWC, basin, tap, shower)
  const sanitaryPieces = Math.round(bathrooms * 4);

  // Waterproofing: Terrace roof slab area + sunken bathroom slabs
  const waterproofingSqft = Math.round(builtUpPerFloor + bathrooms * 50);

  // False Ceiling: Selected rooms or full area
  const falseCeilingSqft =
    hasFalseCeiling || qualityTier === "luxury"
      ? Math.round(builtUpArea * 0.85)
      : qualityTier === "premium"
        ? Math.round(builtUpArea * 0.5)
        : 0;

  // Kitchen Modular: ~18 running feet per kitchen
  const kitchenRunningFt =
    hasModularKitchen || qualityTier === "luxury" || qualityTier === "premium"
      ? Math.round(kitchens * 18)
      : 0;

  // Wardrobes: ~65 sq.ft of shutter front per bedroom
  const wardrobesSqft =
    qualityTier === "premium" || qualityTier === "luxury" ? Math.round(bedrooms * 65) : 0;

  // Labour days: ~0.95 worker-days per sq.ft
  const totalLabourDays = Math.round(builtUpArea * 0.95 * floorFactor);

  // -------------------------------------------------------------------------
  // 2. UNIT RATE LOOKUP BY CITY & SPECIFICATION
  // -------------------------------------------------------------------------

  // Cement
  const cementObj = cityRates.cement[activeCementSpec];
  const cementRate = cementObj.rate;
  const cementCost = cementBags * cementRate;

  // Steel
  const steelObj = cityRates.steel[activeSteelSpec];
  const steelRatePerKg = steelObj.secondaryRate || Math.round(steelObj.rate / 1000);
  const steelCost = steelKg * steelRatePerKg;

  // Sand
  const sandObj = cityRates.sand[activeSandSpec];
  const sandRate = sandObj.rate;
  const sandCost = sandCuft * sandRate;

  // Aggregate
  const aggObj = cityRates.aggregate.coarse20mm;
  const aggRate = aggObj.rate;
  const aggCost = aggregateCuft * aggRate;

  // Bricks
  const brickObj = cityRates.bricks[activeBrickSpec];
  const brickRate = brickObj.rate;
  const brickCost = Math.round(brickPieces * brickRate);

  // Flooring
  const floorObj = cityRates.flooring[activeFlooringSpec];
  const floorRate = floorObj.rate;
  const floorCost = Math.round(flooringSqft * floorRate);

  // Wall Tiles
  const wallTileObj =
    qualityTier === "luxury" || qualityTier === "premium"
      ? cityRates.wallTiles.designerVitrified
      : cityRates.wallTiles.standardCeramic;
  const wallTileRate = wallTileObj.rate;
  const wallTileCost = Math.round(wallTilesSqft * wallTileRate);

  // Paint
  const paintObj = cityRates.paint[activePaintSpec];
  const paintRate = paintObj.rate;
  const paintCost = Math.round(paintLitres * paintRate);

  // Doors (Blended: 1 Main Teak door + balance internal flush/hardwood doors)
  const mainDoorCost = cityRates.doors.premiumTeak.rate;
  const internalDoorRate =
    activeDoorsSpec === "hardwood"
      ? cityRates.doors.hardwood.rate
      : activeDoorsSpec === "premiumTeak"
        ? cityRates.doors.premiumTeak.rate
        : cityRates.doors.flush.rate;
  const internalDoorsCount = Math.max(0, doorsPieces - 1);
  const doorsCost = mainDoorCost + internalDoorsCount * internalDoorRate;
  const blendedDoorRate = Math.round(doorsCost / doorsPieces);

  // Windows
  const windowObj = cityRates.windows[activeWindowsSpec];
  const windowRate = windowObj.rate;
  const windowsCost = Math.round(windowsSqft * windowRate);

  // Electrical
  const wireObj = cityRates.electrical[activeElectricalSpec];
  const pointRate = cityRates.electrical.electricalPoint.rate;
  const electricalPointsCost = electricalPoints * pointRate;
  const electricalWireCost = Math.round(electricalMetres * wireObj.rate);
  const electricalCost = electricalPointsCost + electricalWireCost;

  // Plumbing
  const pipeObj = cityRates.plumbing[activePlumbingSpec];
  const plumbingCost = Math.round(plumbingMetres * pipeObj.rate);

  // Sanitaryware
  const sanitaryObj = cityRates.sanitaryware[activeSanitarySpec];
  const sanitaryRate = sanitaryObj.rate;
  const sanitaryCost = Math.round(sanitaryPieces * sanitaryRate);

  // Waterproofing
  const wpObj =
    qualityTier === "luxury" || qualityTier === "premium"
      ? cityRates.waterproofing.premiumMembrane
      : cityRates.waterproofing.standardPolymer;
  const wpRate = wpObj.rate;
  const waterproofingCost = Math.round(waterproofingSqft * wpRate);

  // Kitchen
  const kitchenRate =
    qualityTier === "luxury" || qualityTier === "premium"
      ? cityRates.kitchen.premiumModular.rate
      : cityRates.kitchen.standardModular.rate;
  const kitchenCost = Math.round(kitchenRunningFt * kitchenRate);

  // Wardrobes
  const wardrobeRate = qualityTier === "luxury" ? 1450 : 950;
  const wardrobesCost = Math.round(wardrobesSqft * wardrobeRate);

  // False Ceiling
  const fcObj =
    qualityTier === "luxury"
      ? cityRates.falseCeiling.designerWoodenRaft
      : cityRates.falseCeiling.gypsumBoard;
  const falseCeilingCost = Math.round(falseCeilingSqft * fcObj.rate);

  // Exterior Elevation
  const hasExteriorWork = qualityTier === "premium" || qualityTier === "luxury";
  const elevationRate = qualityTier === "luxury" ? 220 : qualityTier === "premium" ? 140 : 65;
  const elevationCost = hasExteriorWork ? Math.round(builtUpArea * 0.45 * elevationRate) : 0;

  // Compound Wall & Gate
  const effectiveWallLength = hasCompoundWall
    ? Math.max(120, compoundWallLength || Math.round(Math.sqrt(builtUpPerFloor) * 4))
    : 0;
  const compoundWallRate = 1850; // ₹1,850/R.ft (6ft height brick/block wall with plinth beam)
  const compoundWallCost = Math.round(effectiveWallLength * compoundWallRate);
  const mainGateCost = hasMainGate || hasCompoundWall ? 38000 : 0;

  // Staircase (flights)
  const staircaseRate = qualityTier === "luxury" ? 115000 : 75000;
  const staircaseCost = staircaseCount * staircaseRate;

  // Borewell / Sump / Solar
  const borewellCost = hasBorewell ? 125000 : 0;
  const waterTankCost = hasWaterTank ? 52000 : 0;
  const solarCost = hasSolar ? 190000 : 0;
  const liftCost = hasLift ? 480000 + (floors - 2) * 60000 : 0;

  // -------------------------------------------------------------------------
  // 3. LABOUR COST (City Specific Daily Wages)
  // -------------------------------------------------------------------------
  const blendedLabourWage = labourRates.blendedDaily;
  const labourCost = Math.round(totalLabourDays * blendedLabourWage);

  // -------------------------------------------------------------------------
  // 4. COST ENGINE EQUATION PILLARS (Section 7)
  // -------------------------------------------------------------------------

  // Pure Materials (Core Civil + Architectural Materials)
  const rawMaterialCost =
    cementCost +
    steelCost +
    sandCost +
    aggCost +
    brickCost +
    floorCost +
    wallTileCost +
    paintCost +
    doorsCost +
    windowsCost +
    electricalWireCost +
    plumbingCost +
    sanitaryCost +
    waterproofingCost;

  // Selected Feature Cost (Staircase, Modular Kitchen, False Ceiling, Wardrobes, Lift, Utilities)
  const selectedFeatureCost =
    kitchenCost +
    wardrobesCost +
    falseCeilingCost +
    elevationCost +
    compoundWallCost +
    mainGateCost +
    staircaseCost +
    borewellCost +
    waterTankCost +
    solarCost +
    liftCost;

  // Selected Specification Delta (Impact of premium/luxury specification upgrades)
  // Reflects the delta between economy baseline and the user's selected specifications
  const baselineSpecCost = Math.round(builtUpArea * 45); // Baseline specification reference
  const selectedSpecificationCost =
    cementCost -
    cementBags * cityRates.cement.ppc.rate +
    (steelCost - steelKg * (cityRates.steel.fe415.secondaryRate || 58)) +
    (floorCost - flooringSqft * cityRates.flooring.ceramic.rate) +
    (paintCost - paintLitres * cityRates.paint.economy.rate) +
    (windowsCost - windowsSqft * cityRates.windows.aluminium.rate);

  // Location / Logistics Cost (Transport, local haulage & city logistics factor)
  const logisticsDeltaFactor = Math.max(0, profile.logisticsFactor - 1.0);
  const locationLogisticsCost = Math.round(
    (rawMaterialCost + labourCost) * logisticsDeltaFactor +
      builtUpArea * (profile.tier === "metro" ? 45 : 20),
  );

  // Subtotal & Statutory/Site Contingency (4%)
  const subtotalBeforeContingency =
    rawMaterialCost + labourCost + selectedFeatureCost + locationLogisticsCost;

  const contingencyCost = Math.round(subtotalBeforeContingency * 0.04);
  const estimatedConstructionCost = subtotalBeforeContingency + contingencyCost;
  const effectiveCostPerSqft = Math.round(estimatedConstructionCost / Math.max(1, builtUpArea));

  // -------------------------------------------------------------------------
  // 5. 16-TRADE TRANSPARENT BREAKDOWN (Section 9)
  // -------------------------------------------------------------------------

  const tradeBreakdown: TradeBreakdownLineItem[] = [
    {
      id: "civil_structural",
      tradeName: "Civil & Structural Core",
      description:
        "Excavation, footing trenches, RCC plinth beams, columns, roof slabs & masonry blockwork",
      quantity: builtUpArea,
      unit: "sq.ft built-up",
      unitRate: Math.round((cementCost + steelCost + sandCost + aggCost + brickCost) / builtUpArea),
      estimatedCost: cementCost + steelCost + sandCost + aggCost + brickCost,
      specificationTag: `${activeCementSpec.toUpperCase()} cement · ${activeSteelSpec.toUpperCase()} rebar · ${brickObj.label}`,
      rateSource: `City rate: ${cementObj.label} @ ₹${cementRate}/bag · Steel @ ₹${steelRatePerKg}/kg`,
    },
    {
      id: "materials",
      tradeName: "Raw Materials (Cement, Steel, Sand, Aggregates)",
      description: `${cementBags} bags cement, ${steelTonnes} tonnes steel, ${sandCuft} cu.ft sand & ${aggregateCuft} cu.ft aggregates`,
      quantity: cementBags,
      unit: "bags cement base",
      unitRate: cementRate,
      estimatedCost: cementCost + steelCost + sandCost + aggCost,
      specificationTag: "Primary structural raw materials",
      rateSource: `Cement ₹${cementRate}/bag · Steel ₹${steelRatePerKg}/kg · Sand ₹${sandRate}/cu.ft`,
    },
    {
      id: "labour",
      tradeName: "Labour & Trades Execution",
      description: `Masons (₹${labourRates.mason}/day), Helpers (₹${labourRates.helper}/day), Bar benders & Carpenters (₹${labourRates.barBender}/day)`,
      quantity: totalLabourDays,
      unit: "worker-days",
      unitRate: blendedLabourWage,
      estimatedCost: labourCost,
      specificationTag: `${resolvedCityName} daily wage schedule (blended ₹${blendedLabourWage}/day)`,
      rateSource: "Indicative India city-wise construction market references",
    },
    {
      id: "electrical",
      tradeName: "Electrical Systems & Conduiting",
      description: `${electricalPoints} modular points, distribution board, concealed conduits & FRLS copper wiring`,
      quantity: electricalPoints,
      unit: "points",
      unitRate: Math.round(electricalCost / Math.max(1, electricalPoints)),
      estimatedCost: electricalCost,
      specificationTag: wireObj.label,
      rateSource: `Point wiring @ ₹${pointRate}/pt + FRLS wire @ ₹${wireObj.rate}/m`,
    },
    {
      id: "plumbing",
      tradeName: "Plumbing & Drainage Network",
      description: `${plumbingMetres} metres concealed CPVC water supply & SWR PVC drainage network`,
      quantity: plumbingMetres,
      unit: "metres",
      unitRate: pipeObj.rate,
      estimatedCost: plumbingCost,
      specificationTag: pipeObj.label,
      rateSource: `Concealed pipeline @ ₹${pipeObj.rate}/metre (Astral/Ashirvad standard)`,
    },
    {
      id: "sanitary",
      tradeName: "Sanitaryware & Bath Fittings",
      description: `${sanitaryPieces} fixtures across ${bathrooms} bathrooms (EWC commodes, washbasins & diverters)`,
      quantity: sanitaryPieces,
      unit: "pieces",
      unitRate: sanitaryRate,
      estimatedCost: sanitaryCost,
      specificationTag: sanitaryObj.label,
      rateSource: `Sanitary fixtures @ ₹${sanitaryRate}/fixture average`,
    },
    {
      id: "flooring",
      tradeName: "Flooring & Skirting Works",
      description: `${flooringSqft} sq.ft finished flooring with leveling screed, spacer grouting & skirting`,
      quantity: flooringSqft,
      unit: "sq.ft",
      unitRate: floorRate,
      estimatedCost: floorCost,
      specificationTag: floorObj.label,
      rateSource: `City rate: ${floorObj.label} @ ₹${floorRate}/sq.ft`,
    },
    {
      id: "doors_windows",
      tradeName: "Doors & Windows Joinery",
      description: `${doorsPieces} doors (1 Teak main + ${internalDoorsCount} internal) & ${windowsSqft} sq.ft windows`,
      quantity: doorsPieces,
      unit: "doors + window set",
      unitRate: Math.round((doorsCost + windowsCost) / Math.max(1, doorsPieces)),
      estimatedCost: doorsCost + windowsCost,
      specificationTag: `${activeDoorsSpec} doors & ${activeWindowsSpec} windows`,
      rateSource: `Teak main ₹${mainDoorCost} + Windows @ ₹${windowRate}/sq.ft`,
    },
    {
      id: "painting",
      tradeName: "Painting & Wall Surface Finishing",
      description: `${paintLitres} litres paint with 2 coats acrylic wall putty, 1 coat primer & 2 coats finish`,
      quantity: paintLitres,
      unit: "litres",
      unitRate: paintRate,
      estimatedCost: paintCost,
      specificationTag: paintObj.label,
      rateSource: `Acrylic emulsion @ ₹${paintRate}/litre (Asian Paints/Berger)`,
    },
    {
      id: "waterproofing",
      tradeName: "Waterproofing & Moisture Barriers",
      description: `${waterproofingSqft} sq.ft coverage across terrace roof slab, sunken toilets & plinth DPC`,
      quantity: waterproofingSqft,
      unit: "sq.ft",
      unitRate: wpRate,
      estimatedCost: waterproofingCost,
      specificationTag: wpObj.label,
      rateSource: `Polymer coating @ ₹${wpRate}/sq.ft (Dr. Fixit / Fosroc)`,
    },
    {
      id: "kitchen",
      tradeName: "Kitchen Cabinetry & Countertops",
      description:
        kitchenRunningFt > 0
          ? `${kitchenRunningFt} running ft modular kitchen cabinetry & quartz/granite countertop`
          : "Standard civil kitchen counter (Modular cabinetry not selected)",
      quantity: Math.max(1, kitchenRunningFt),
      unit: kitchenRunningFt > 0 ? "running ft" : "lumpsum",
      unitRate: kitchenRunningFt > 0 ? kitchenRate : 0,
      estimatedCost: kitchenCost,
      specificationTag:
        kitchenRunningFt > 0 ? "Modular kitchen cabinets & countertop" : "Civil counter base",
      rateSource:
        kitchenRunningFt > 0 ? `Cabinetry @ ₹${kitchenRate}/rft` : "Included in civil masonry",
    },
    {
      id: "wardrobes",
      tradeName: "Wardrobes & Bedroom Storage",
      description:
        wardrobesSqft > 0
          ? `${wardrobesSqft} sq.ft full-height modular bedroom wardrobes with laminate/acrylic finish`
          : "Modular wardrobes not selected (civil provision only)",
      quantity: Math.max(1, wardrobesSqft),
      unit: wardrobesSqft > 0 ? "sq.ft" : "provision",
      unitRate: wardrobesSqft > 0 ? wardrobeRate : 0,
      estimatedCost: wardrobesCost,
      specificationTag: wardrobesSqft > 0 ? "BWP ply modular wardrobes" : "Unselected option",
      rateSource:
        wardrobesSqft > 0 ? `Wardrobes @ ₹${wardrobeRate}/sq.ft shutter area` : "Excluded",
    },
    {
      id: "false_ceiling",
      tradeName: "False Ceiling & Ambient Lighting",
      description:
        falseCeilingSqft > 0
          ? `${falseCeilingSqft} sq.ft Saint-Gobain gypsum board false ceiling with perimeter cove lighting`
          : "Standard plaster ceiling (False ceiling not selected)",
      quantity: Math.max(1, falseCeilingSqft),
      unit: falseCeilingSqft > 0 ? "sq.ft" : "sq.ft plaster",
      unitRate: falseCeilingSqft > 0 ? fcObj.rate : 0,
      estimatedCost: falseCeilingCost,
      specificationTag: falseCeilingSqft > 0 ? fcObj.label : "Finished slab plaster",
      rateSource:
        falseCeilingSqft > 0
          ? `Gypsum false ceiling @ ₹${fcObj.rate}/sq.ft`
          : "Included in plaster",
    },
    {
      id: "exterior_elevation",
      tradeName: "Exterior Architectural Elevation",
      description: hasExteriorWork
        ? "3D architectural elevation treatment, texture paint, louvers & exterior lighting accents"
        : "Standard exterior double-coat plaster and exterior weather coat paint",
      quantity: 1,
      unit: "facade setup",
      unitRate: elevationCost,
      estimatedCost: elevationCost,
      specificationTag: hasExteriorWork
        ? "3D Facade Elevation Package"
        : "Standard exterior finish",
      rateSource: hasExteriorWork
        ? `Elevation package @ ₹${elevationRate}/sq.ft elevation face`
        : "Standard",
    },
    {
      id: "compound_wall_gate",
      tradeName: "Compound Wall & Main Entrance Gate",
      description:
        compoundWallCost > 0 || mainGateCost > 0
          ? `${effectiveWallLength} R.ft compound wall (6ft height) with designer heavy mild-steel entrance gate`
          : "Boundary wall not included in this configuration",
      quantity: Math.max(1, effectiveWallLength),
      unit: effectiveWallLength > 0 ? "R.ft" : "unit",
      unitRate: effectiveWallLength > 0 ? compoundWallRate : 0,
      estimatedCost: compoundWallCost + mainGateCost,
      specificationTag: "Masonry compound wall with RCC plinth & MS gate",
      rateSource:
        effectiveWallLength > 0
          ? `Wall @ ₹${compoundWallRate}/R.ft + Gate ₹${mainGateCost}`
          : "Excluded",
    },
    {
      id: "other_inclusions",
      tradeName: "Other Selected Inclusions & Utilities",
      description:
        [
          staircaseCost > 0 ? `${staircaseCount} staircase flight(s)` : null,
          borewellCost > 0 ? "Borewell & submersible pump" : null,
          waterTankCost > 0 ? "Underground sump & overhead tank" : null,
          solarCost > 0 ? "3 kW Rooftop Solar PV system" : null,
          liftCost > 0 ? "Residential elevator" : null,
        ]
          .filter(Boolean)
          .join(" · ") || "Standard vertical circulation & site connections",
      quantity: 1,
      unit: "package",
      unitRate: staircaseCost + borewellCost + waterTankCost + solarCost + liftCost,
      estimatedCost: staircaseCost + borewellCost + waterTankCost + solarCost + liftCost,
      specificationTag: "Architectural & utility additions",
      rateSource: "Engineered items benchmark rates",
    },
  ];

  return {
    city: profile.name,
    state: profile.state,
    isApproximate,
    qualityTier,
    builtUpArea,
    floors,
    quantities: {
      cementBags,
      steelTonnes,
      steelKg,
      sandM3,
      sandCuft,
      aggregateM3,
      aggregateCuft,
      brickPieces,
      flooringSqft,
      wallTilesSqft,
      paintLitres,
      doorsPieces,
      windowsSqft,
      electricalMetres,
      electricalPoints,
      plumbingMetres,
      sanitaryPieces,
      waterproofingSqft,
      falseCeilingSqft,
      kitchenRunningFt,
      totalLabourDays,
    },
    costEquation: {
      materialCost: rawMaterialCost,
      labourCost,
      selectedFeatureCost,
      selectedSpecificationCost,
      locationLogisticsCost,
      subtotal: subtotalBeforeContingency,
      contingencyCost,
      estimatedConstructionCost,
      effectiveCostPerSqft,
    },
    tradeBreakdown,
    labels: {
      rateDatabaseNotice:
        "Rate database: Indicative India city-wise construction market references",
      rateTypeNotice: isApproximate
        ? "Other City selected: Using All-India regional baseline rates. Verify with local suppliers."
        : `Indicative city-wise market rates for ${resolvedCityName}, ${profile.state}`,
      preliminaryNotice: "AI-Assisted Preliminary Construction Estimate",
      marketFluctuationNotice:
        "Actual cost varies according to structural design, soil conditions, local supplier quotations, labour availability, transportation, approvals and market fluctuations. Rates are estimates for preliminary planning and are not supplier quotations.",
    },
  };
}
