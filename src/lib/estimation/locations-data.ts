/**
 * BUILDWISE AI — All-India Location Registry & Market Hub Mapping.
 *
 * Supports cities, towns, municipalities, mandals, districts, and PIN codes across India.
 * Never restricts the user to a small list of metropolitan cities.
 */

export interface LocationInfo {
  id: string;
  city: string;
  town?: string;
  district?: string;
  state: string;
  pinCode?: string;
  country: "India";
  tier: "metro" | "tier2" | "tier3" | "town" | "custom";
  /** If true, live wholesale yard prices are directly reported from this market */
  isExactLiveMarket: boolean;
  /** Reference market city used when exact local quotes are unavailable */
  nearestMarketHub: {
    id: string;
    city: string;
    district?: string;
    state: string;
    distanceKm?: number;
  };
  /** Cost factor relative to national base (e.g. 0.94 - 1.20) */
  factor: number;
  isCustom?: boolean;
}

/** National default fallback location */
export const NATIONAL_LOCATION: LocationInfo = {
  id: "national",
  city: "National Average",
  district: "All India",
  state: "India",
  country: "India",
  tier: "metro",
  isExactLiveMarket: false,
  nearestMarketHub: {
    id: "national",
    city: "National Benchmark",
    state: "India",
  },
  factor: 1.0,
};

/** Pre-indexed comprehensive All-India cities, towns, and districts */
export const ALL_INDIA_LOCATIONS: LocationInfo[] = [
  // --- Andhra Pradesh ---
  {
    id: "guntur-ap",
    city: "Guntur",
    district: "Guntur",
    state: "Andhra Pradesh",
    pinCode: "522002",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: true,
    nearestMarketHub: {
      id: "vijayawada-ap",
      city: "Vijayawada",
      state: "Andhra Pradesh",
      distanceKm: 34,
    },
    factor: 0.97,
  },
  {
    id: "tenali-ap",
    city: "Tenali",
    town: "Tenali Municipality",
    district: "Guntur",
    state: "Andhra Pradesh",
    pinCode: "522201",
    country: "India",
    tier: "town",
    isExactLiveMarket: false,
    nearestMarketHub: { id: "guntur-ap", city: "Guntur", state: "Andhra Pradesh", distanceKm: 26 },
    factor: 0.95,
  },
  {
    id: "mangalagiri-ap",
    city: "Mangalagiri",
    town: "Mangalagiri Tadepalli Municipal Corporation",
    district: "Guntur",
    state: "Andhra Pradesh",
    pinCode: "522503",
    country: "India",
    tier: "town",
    isExactLiveMarket: false,
    nearestMarketHub: {
      id: "vijayawada-ap",
      city: "Vijayawada",
      state: "Andhra Pradesh",
      distanceKm: 14,
    },
    factor: 0.98,
  },
  {
    id: "vijayawada-ap",
    city: "Vijayawada",
    district: "NTR District",
    state: "Andhra Pradesh",
    pinCode: "520001",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: true,
    nearestMarketHub: {
      id: "vijayawada-ap",
      city: "Vijayawada",
      state: "Andhra Pradesh",
      distanceKm: 0,
    },
    factor: 0.99,
  },
  {
    id: "ongole-ap",
    city: "Ongole",
    district: "Prakasam",
    state: "Andhra Pradesh",
    pinCode: "523001",
    country: "India",
    tier: "tier3",
    isExactLiveMarket: false,
    nearestMarketHub: { id: "guntur-ap", city: "Guntur", state: "Andhra Pradesh", distanceKm: 112 },
    factor: 0.96,
  },
  {
    id: "visakhapatnam-ap",
    city: "Visakhapatnam",
    district: "Visakhapatnam",
    state: "Andhra Pradesh",
    pinCode: "530001",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: true,
    nearestMarketHub: {
      id: "visakhapatnam-ap",
      city: "Visakhapatnam",
      state: "Andhra Pradesh",
      distanceKm: 0,
    },
    factor: 1.02,
  },
  {
    id: "tirupati-ap",
    city: "Tirupati",
    district: "Tirupati",
    state: "Andhra Pradesh",
    pinCode: "517501",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: true,
    nearestMarketHub: { id: "chennai-tn", city: "Chennai", state: "Tamil Nadu", distanceKm: 135 },
    factor: 1.0,
  },
  {
    id: "nellore-ap",
    city: "Nellore",
    district: "SPSR Nellore",
    state: "Andhra Pradesh",
    pinCode: "524001",
    country: "India",
    tier: "tier3",
    isExactLiveMarket: false,
    nearestMarketHub: { id: "chennai-tn", city: "Chennai", state: "Tamil Nadu", distanceKm: 175 },
    factor: 0.98,
  },
  {
    id: "kurnool-ap",
    city: "Kurnool",
    district: "Kurnool",
    state: "Andhra Pradesh",
    pinCode: "518001",
    country: "India",
    tier: "tier3",
    isExactLiveMarket: false,
    nearestMarketHub: {
      id: "hyderabad-ts",
      city: "Hyderabad",
      state: "Telangana",
      distanceKm: 215,
    },
    factor: 0.96,
  },
  {
    id: "kakinada-ap",
    city: "Kakinada",
    district: "Kakinada",
    state: "Andhra Pradesh",
    pinCode: "533001",
    country: "India",
    tier: "tier3",
    isExactLiveMarket: false,
    nearestMarketHub: {
      id: "visakhapatnam-ap",
      city: "Visakhapatnam",
      state: "Andhra Pradesh",
      distanceKm: 152,
    },
    factor: 0.98,
  },
  {
    id: "rajahmundry-ap",
    city: "Rajahmundry",
    district: "East Godavari",
    state: "Andhra Pradesh",
    pinCode: "533101",
    country: "India",
    tier: "tier3",
    isExactLiveMarket: false,
    nearestMarketHub: {
      id: "vijayawada-ap",
      city: "Vijayawada",
      state: "Andhra Pradesh",
      distanceKm: 158,
    },
    factor: 0.97,
  },
  {
    id: "bapatla-ap",
    city: "Bapatla",
    town: "Bapatla Municipality",
    district: "Bapatla",
    state: "Andhra Pradesh",
    pinCode: "522101",
    country: "India",
    tier: "town",
    isExactLiveMarket: false,
    nearestMarketHub: { id: "guntur-ap", city: "Guntur", state: "Andhra Pradesh", distanceKm: 52 },
    factor: 0.95,
  },
  {
    id: "narasaraopet-ap",
    city: "Narasaraopet",
    town: "Narasaraopet",
    district: "Palnadu",
    state: "Andhra Pradesh",
    pinCode: "522601",
    country: "India",
    tier: "town",
    isExactLiveMarket: false,
    nearestMarketHub: { id: "guntur-ap", city: "Guntur", state: "Andhra Pradesh", distanceKm: 48 },
    factor: 0.95,
  },

  // --- Telangana ---
  {
    id: "hyderabad-ts",
    city: "Hyderabad",
    district: "Hyderabad",
    state: "Telangana",
    pinCode: "500001",
    country: "India",
    tier: "metro",
    isExactLiveMarket: true,
    nearestMarketHub: { id: "hyderabad-ts", city: "Hyderabad", state: "Telangana", distanceKm: 0 },
    factor: 0.98,
  },
  {
    id: "secunderabad-ts",
    city: "Secunderabad",
    district: "Hyderabad / Medchal",
    state: "Telangana",
    pinCode: "500003",
    country: "India",
    tier: "metro",
    isExactLiveMarket: true,
    nearestMarketHub: { id: "hyderabad-ts", city: "Hyderabad", state: "Telangana", distanceKm: 8 },
    factor: 0.98,
  },
  {
    id: "warangal-ts",
    city: "Warangal",
    district: "Warangal",
    state: "Telangana",
    pinCode: "506002",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: true,
    nearestMarketHub: {
      id: "hyderabad-ts",
      city: "Hyderabad",
      state: "Telangana",
      distanceKm: 145,
    },
    factor: 0.96,
  },
  {
    id: "karimnagar-ts",
    city: "Karimnagar",
    district: "Karimnagar",
    state: "Telangana",
    pinCode: "505001",
    country: "India",
    tier: "tier3",
    isExactLiveMarket: false,
    nearestMarketHub: { id: "warangal-ts", city: "Warangal", state: "Telangana", distanceKm: 75 },
    factor: 0.95,
  },
  {
    id: "nizamabad-ts",
    city: "Nizamabad",
    district: "Nizamabad",
    state: "Telangana",
    pinCode: "503001",
    country: "India",
    tier: "tier3",
    isExactLiveMarket: false,
    nearestMarketHub: {
      id: "hyderabad-ts",
      city: "Hyderabad",
      state: "Telangana",
      distanceKm: 172,
    },
    factor: 0.96,
  },
  {
    id: "khammam-ts",
    city: "Khammam",
    district: "Khammam",
    state: "Telangana",
    pinCode: "507001",
    country: "India",
    tier: "tier3",
    isExactLiveMarket: false,
    nearestMarketHub: {
      id: "vijayawada-ap",
      city: "Vijayawada",
      state: "Andhra Pradesh",
      distanceKm: 125,
    },
    factor: 0.96,
  },
  {
    id: "ramagundam-ts",
    city: "Ramagundam",
    district: "Peddapalli",
    state: "Telangana",
    pinCode: "505208",
    country: "India",
    tier: "town",
    isExactLiveMarket: false,
    nearestMarketHub: {
      id: "karimnagar-ts",
      city: "Karimnagar",
      state: "Telangana",
      distanceKm: 65,
    },
    factor: 0.95,
  },
  {
    id: "mahbubnagar-ts",
    city: "Mahbubnagar",
    district: "Mahbubnagar",
    state: "Telangana",
    pinCode: "509001",
    country: "India",
    tier: "town",
    isExactLiveMarket: false,
    nearestMarketHub: { id: "hyderabad-ts", city: "Hyderabad", state: "Telangana", distanceKm: 98 },
    factor: 0.95,
  },

  // --- Karnataka ---
  {
    id: "bengaluru-ka",
    city: "Bengaluru",
    district: "Bengaluru Urban",
    state: "Karnataka",
    pinCode: "560001",
    country: "India",
    tier: "metro",
    isExactLiveMarket: true,
    nearestMarketHub: { id: "bengaluru-ka", city: "Bengaluru", state: "Karnataka", distanceKm: 0 },
    factor: 1.06,
  },
  {
    id: "mysuru-ka",
    city: "Mysuru",
    district: "Mysuru",
    state: "Karnataka",
    pinCode: "570001",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: true,
    nearestMarketHub: {
      id: "bengaluru-ka",
      city: "Bengaluru",
      state: "Karnataka",
      distanceKm: 140,
    },
    factor: 1.02,
  },
  {
    id: "mangalore-ka",
    city: "Mangalore",
    district: "Dakshina Kannada",
    state: "Karnataka",
    pinCode: "575001",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: true,
    nearestMarketHub: {
      id: "bengaluru-ka",
      city: "Bengaluru",
      state: "Karnataka",
      distanceKm: 350,
    },
    factor: 1.03,
  },
  {
    id: "hubballi-ka",
    city: "Hubballi-Dharwad",
    district: "Dharwad",
    state: "Karnataka",
    pinCode: "580020",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: false,
    nearestMarketHub: {
      id: "bengaluru-ka",
      city: "Bengaluru",
      state: "Karnataka",
      distanceKm: 410,
    },
    factor: 0.99,
  },
  {
    id: "mangaluru-ka",
    city: "Mangaluru",
    district: "Dakshina Kannada",
    state: "Karnataka",
    pinCode: "575001",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: true,
    nearestMarketHub: { id: "mangaluru-ka", city: "Mangaluru", state: "Karnataka", distanceKm: 0 },
    factor: 1.04,
  },

  // --- Tamil Nadu ---
  {
    id: "chennai-tn",
    city: "Chennai",
    district: "Chennai",
    state: "Tamil Nadu",
    pinCode: "600001",
    country: "India",
    tier: "metro",
    isExactLiveMarket: true,
    nearestMarketHub: { id: "chennai-tn", city: "Chennai", state: "Tamil Nadu", distanceKm: 0 },
    factor: 1.02,
  },
  {
    id: "coimbatore-tn",
    city: "Coimbatore",
    district: "Coimbatore",
    state: "Tamil Nadu",
    pinCode: "641001",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: true,
    nearestMarketHub: {
      id: "coimbatore-tn",
      city: "Coimbatore",
      state: "Tamil Nadu",
      distanceKm: 0,
    },
    factor: 1.01,
  },
  {
    id: "madurai-tn",
    city: "Madurai",
    district: "Madurai",
    state: "Tamil Nadu",
    pinCode: "625001",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: false,
    nearestMarketHub: { id: "chennai-tn", city: "Chennai", state: "Tamil Nadu", distanceKm: 460 },
    factor: 0.98,
  },
  {
    id: "salem-tn",
    city: "Salem",
    district: "Salem",
    state: "Tamil Nadu",
    pinCode: "636001",
    country: "India",
    tier: "tier3",
    isExactLiveMarket: false,
    nearestMarketHub: {
      id: "coimbatore-tn",
      city: "Coimbatore",
      state: "Tamil Nadu",
      distanceKm: 160,
    },
    factor: 0.98,
  },
  {
    id: "tiruchirappalli-tn",
    city: "Tiruchirappalli",
    district: "Tiruchirappalli",
    state: "Tamil Nadu",
    pinCode: "620001",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: true,
    nearestMarketHub: {
      id: "tiruchirappalli-tn",
      city: "Tiruchirappalli",
      state: "Tamil Nadu",
      distanceKm: 0,
    },
    factor: 0.98,
  },

  // --- Maharashtra ---
  {
    id: "mumbai-mh",
    city: "Mumbai",
    district: "Mumbai City / Suburban",
    state: "Maharashtra",
    pinCode: "400001",
    country: "India",
    tier: "metro",
    isExactLiveMarket: true,
    nearestMarketHub: { id: "mumbai-mh", city: "Mumbai", state: "Maharashtra", distanceKm: 0 },
    factor: 1.18,
  },
  {
    id: "pune-mh",
    city: "Pune",
    district: "Pune",
    state: "Maharashtra",
    pinCode: "411001",
    country: "India",
    tier: "metro",
    isExactLiveMarket: true,
    nearestMarketHub: { id: "pune-mh", city: "Pune", state: "Maharashtra", distanceKm: 0 },
    factor: 1.08,
  },
  {
    id: "nagpur-mh",
    city: "Nagpur",
    district: "Nagpur",
    state: "Maharashtra",
    pinCode: "440001",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: true,
    nearestMarketHub: { id: "nagpur-mh", city: "Nagpur", state: "Maharashtra", distanceKm: 0 },
    factor: 1.01,
  },
  {
    id: "nashik-mh",
    city: "Nashik",
    district: "Nashik",
    state: "Maharashtra",
    pinCode: "422001",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: false,
    nearestMarketHub: { id: "mumbai-mh", city: "Mumbai", state: "Maharashtra", distanceKm: 165 },
    factor: 1.02,
  },
  {
    id: "thane-mh",
    city: "Thane",
    district: "Thane",
    state: "Maharashtra",
    pinCode: "400601",
    country: "India",
    tier: "metro",
    isExactLiveMarket: true,
    nearestMarketHub: { id: "mumbai-mh", city: "Mumbai", state: "Maharashtra", distanceKm: 25 },
    factor: 1.14,
  },
  {
    id: "aurangabad-mh",
    city: "Chhatrapati Sambhaji Nagar (Aurangabad)",
    district: "Aurangabad",
    state: "Maharashtra",
    pinCode: "431001",
    country: "India",
    tier: "tier3",
    isExactLiveMarket: false,
    nearestMarketHub: { id: "pune-mh", city: "Pune", state: "Maharashtra", distanceKm: 235 },
    factor: 0.99,
  },

  // --- Gujarat ---
  {
    id: "ahmedabad-gj",
    city: "Ahmedabad",
    district: "Ahmedabad",
    state: "Gujarat",
    pinCode: "380001",
    country: "India",
    tier: "metro",
    isExactLiveMarket: true,
    nearestMarketHub: { id: "ahmedabad-gj", city: "Ahmedabad", state: "Gujarat", distanceKm: 0 },
    factor: 0.95,
  },
  {
    id: "surat-gj",
    city: "Surat",
    district: "Surat",
    state: "Gujarat",
    pinCode: "395001",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: true,
    nearestMarketHub: { id: "surat-gj", city: "Surat", state: "Gujarat", distanceKm: 0 },
    factor: 0.97,
  },
  {
    id: "vadodara-gj",
    city: "Vadodara",
    district: "Vadodara",
    state: "Gujarat",
    pinCode: "390001",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: false,
    nearestMarketHub: { id: "ahmedabad-gj", city: "Ahmedabad", state: "Gujarat", distanceKm: 110 },
    factor: 0.96,
  },
  {
    id: "rajkot-gj",
    city: "Rajkot",
    district: "Rajkot",
    state: "Gujarat",
    pinCode: "360001",
    country: "India",
    tier: "tier3",
    isExactLiveMarket: false,
    nearestMarketHub: { id: "ahmedabad-gj", city: "Ahmedabad", state: "Gujarat", distanceKm: 215 },
    factor: 0.95,
  },

  // --- Delhi NCR & North ---
  {
    id: "delhi-dl",
    city: "New Delhi",
    district: "New Delhi",
    state: "Delhi",
    pinCode: "110001",
    country: "India",
    tier: "metro",
    isExactLiveMarket: true,
    nearestMarketHub: { id: "delhi-dl", city: "New Delhi", state: "Delhi", distanceKm: 0 },
    factor: 1.1,
  },
  {
    id: "noida-up",
    city: "Noida / Greater Noida",
    district: "Gautam Buddha Nagar",
    state: "Uttar Pradesh",
    pinCode: "201301",
    country: "India",
    tier: "metro",
    isExactLiveMarket: true,
    nearestMarketHub: { id: "delhi-dl", city: "New Delhi", state: "Delhi", distanceKm: 22 },
    factor: 1.08,
  },
  {
    id: "gurugram-hr",
    city: "Gurugram (Gurgaon)",
    district: "Gurugram",
    state: "Haryana",
    pinCode: "122001",
    country: "India",
    tier: "metro",
    isExactLiveMarket: true,
    nearestMarketHub: { id: "delhi-dl", city: "New Delhi", state: "Delhi", distanceKm: 30 },
    factor: 1.12,
  },
  {
    id: "faridabad-hr",
    city: "Faridabad",
    district: "Faridabad",
    state: "Haryana",
    pinCode: "121001",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: false,
    nearestMarketHub: { id: "delhi-dl", city: "New Delhi", state: "Delhi", distanceKm: 28 },
    factor: 1.07,
  },
  {
    id: "ghaziabad-up",
    city: "Ghaziabad",
    district: "Ghaziabad",
    state: "Uttar Pradesh",
    pinCode: "201001",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: false,
    nearestMarketHub: { id: "delhi-dl", city: "New Delhi", state: "Delhi", distanceKm: 25 },
    factor: 1.06,
  },

  // --- Uttar Pradesh ---
  {
    id: "lucknow-up",
    city: "Lucknow",
    district: "Lucknow",
    state: "Uttar Pradesh",
    pinCode: "226001",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: true,
    nearestMarketHub: { id: "lucknow-up", city: "Lucknow", state: "Uttar Pradesh", distanceKm: 0 },
    factor: 0.98,
  },
  {
    id: "kanpur-up",
    city: "Kanpur",
    district: "Kanpur Nagar",
    state: "Uttar Pradesh",
    pinCode: "208001",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: true,
    nearestMarketHub: { id: "kanpur-up", city: "Kanpur", state: "Uttar Pradesh", distanceKm: 0 },
    factor: 0.97,
  },
  {
    id: "varanasi-up",
    city: "Varanasi",
    district: "Varanasi",
    state: "Uttar Pradesh",
    pinCode: "221001",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: false,
    nearestMarketHub: {
      id: "lucknow-up",
      city: "Lucknow",
      state: "Uttar Pradesh",
      distanceKm: 310,
    },
    factor: 0.97,
  },
  {
    id: "agra-up",
    city: "Agra",
    district: "Agra",
    state: "Uttar Pradesh",
    pinCode: "282001",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: false,
    nearestMarketHub: { id: "delhi-dl", city: "New Delhi", state: "Delhi", distanceKm: 210 },
    factor: 0.98,
  },
  {
    id: "meerut-up",
    city: "Meerut",
    district: "Meerut",
    state: "Uttar Pradesh",
    pinCode: "250001",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: true,
    nearestMarketHub: { id: "delhi-dl", city: "New Delhi", state: "Delhi", distanceKm: 70 },
    factor: 1.01,
  },
  {
    id: "prayagraj-up",
    city: "Prayagraj (Allahabad)",
    district: "Prayagraj",
    state: "Uttar Pradesh",
    pinCode: "211001",
    country: "India",
    tier: "tier3",
    isExactLiveMarket: false,
    nearestMarketHub: { id: "kanpur-up", city: "Kanpur", state: "Uttar Pradesh", distanceKm: 200 },
    factor: 0.96,
  },

  // --- West Bengal ---
  {
    id: "kolkata-wb",
    city: "Kolkata",
    district: "Kolkata",
    state: "West Bengal",
    pinCode: "700001",
    country: "India",
    tier: "metro",
    isExactLiveMarket: true,
    nearestMarketHub: { id: "kolkata-wb", city: "Kolkata", state: "West Bengal", distanceKm: 0 },
    factor: 0.97,
  },
  {
    id: "howrah-wb",
    city: "Howrah",
    district: "Howrah",
    state: "West Bengal",
    pinCode: "711101",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: true,
    nearestMarketHub: { id: "kolkata-wb", city: "Kolkata", state: "West Bengal", distanceKm: 10 },
    factor: 0.97,
  },
  {
    id: "siliguri-wb",
    city: "Siliguri",
    district: "Darjeeling / Jalpaiguri",
    state: "West Bengal",
    pinCode: "734001",
    country: "India",
    tier: "tier3",
    isExactLiveMarket: false,
    nearestMarketHub: { id: "kolkata-wb", city: "Kolkata", state: "West Bengal", distanceKm: 560 },
    factor: 1.05,
  },

  // --- Rajasthan ---
  {
    id: "jaipur-rj",
    city: "Jaipur",
    district: "Jaipur",
    state: "Rajasthan",
    pinCode: "302001",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: true,
    nearestMarketHub: { id: "jaipur-rj", city: "Jaipur", state: "Rajasthan", distanceKm: 0 },
    factor: 0.98,
  },
  {
    id: "jodhpur-rj",
    city: "Jodhpur",
    district: "Jodhpur",
    state: "Rajasthan",
    pinCode: "342001",
    country: "India",
    tier: "tier3",
    isExactLiveMarket: false,
    nearestMarketHub: { id: "jaipur-rj", city: "Jaipur", state: "Rajasthan", distanceKm: 330 },
    factor: 0.96,
  },
  {
    id: "udaipur-rj",
    city: "Udaipur",
    district: "Udaipur",
    state: "Rajasthan",
    pinCode: "313001",
    country: "India",
    tier: "tier3",
    isExactLiveMarket: false,
    nearestMarketHub: { id: "ahmedabad-gj", city: "Ahmedabad", state: "Gujarat", distanceKm: 260 },
    factor: 0.97,
  },

  // --- Kerala ---
  {
    id: "kochi-kl",
    city: "Kochi (Ernakulam)",
    district: "Ernakulam",
    state: "Kerala",
    pinCode: "682001",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: true,
    nearestMarketHub: { id: "kochi-kl", city: "Kochi", state: "Kerala", distanceKm: 0 },
    factor: 1.15,
  },
  {
    id: "thiruvananthapuram-kl",
    city: "Thiruvananthapuram",
    district: "Thiruvananthapuram",
    state: "Kerala",
    pinCode: "695001",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: true,
    nearestMarketHub: { id: "kochi-kl", city: "Kochi", state: "Kerala", distanceKm: 205 },
    factor: 1.14,
  },
  {
    id: "kozhikode-kl",
    city: "Kozhikode (Calicut)",
    district: "Kozhikode",
    state: "Kerala",
    pinCode: "673001",
    country: "India",
    tier: "tier3",
    isExactLiveMarket: false,
    nearestMarketHub: { id: "kochi-kl", city: "Kochi", state: "Kerala", distanceKm: 190 },
    factor: 1.12,
  },

  // --- Madhya Pradesh ---
  {
    id: "indore-mp",
    city: "Indore",
    district: "Indore",
    state: "Madhya Pradesh",
    pinCode: "452001",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: true,
    nearestMarketHub: { id: "indore-mp", city: "Indore", state: "Madhya Pradesh", distanceKm: 0 },
    factor: 0.96,
  },
  {
    id: "bhopal-mp",
    city: "Bhopal",
    district: "Bhopal",
    state: "Madhya Pradesh",
    pinCode: "462001",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: true,
    nearestMarketHub: { id: "bhopal-mp", city: "Bhopal", state: "Madhya Pradesh", distanceKm: 0 },
    factor: 0.96,
  },

  // --- Punjab & Chandigarh ---
  {
    id: "chandigarh-pb",
    city: "Chandigarh",
    district: "Chandigarh / Mohali / Panchkula",
    state: "Punjab / Haryana",
    pinCode: "160017",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: true,
    nearestMarketHub: { id: "chandigarh-pb", city: "Chandigarh", state: "Punjab", distanceKm: 0 },
    factor: 1.05,
  },
  {
    id: "ludhiana-pb",
    city: "Ludhiana",
    district: "Ludhiana",
    state: "Punjab",
    pinCode: "141001",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: true,
    nearestMarketHub: { id: "ludhiana-pb", city: "Ludhiana", state: "Punjab", distanceKm: 0 },
    factor: 1.02,
  },
  {
    id: "amritsar-pb",
    city: "Amritsar",
    district: "Amritsar",
    state: "Punjab",
    pinCode: "143001",
    country: "India",
    tier: "tier3",
    isExactLiveMarket: false,
    nearestMarketHub: { id: "ludhiana-pb", city: "Ludhiana", state: "Punjab", distanceKm: 140 },
    factor: 1.0,
  },

  // --- Bihar & Jharkhand ---
  {
    id: "patna-br",
    city: "Patna",
    district: "Patna",
    state: "Bihar",
    pinCode: "800001",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: true,
    nearestMarketHub: { id: "patna-br", city: "Patna", state: "Bihar", distanceKm: 0 },
    factor: 0.99,
  },
  {
    id: "ranchi-jh",
    city: "Ranchi",
    district: "Ranchi",
    state: "Jharkhand",
    pinCode: "834001",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: true,
    nearestMarketHub: { id: "ranchi-jh", city: "Ranchi", state: "Jharkhand", distanceKm: 0 },
    factor: 0.98,
  },
  {
    id: "jamshedpur-jh",
    city: "Jamshedpur (Tatanagar)",
    district: "East Singhbhum",
    state: "Jharkhand",
    pinCode: "831001",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: true,
    nearestMarketHub: {
      id: "jamshedpur-jh",
      city: "Jamshedpur",
      state: "Jharkhand",
      distanceKm: 0,
    },
    factor: 0.97,
  },

  // --- Odisha ---
  {
    id: "bhubaneswar-od",
    city: "Bhubaneswar",
    district: "Khordha",
    state: "Odisha",
    pinCode: "751001",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: true,
    nearestMarketHub: { id: "bhubaneswar-od", city: "Bhubaneswar", state: "Odisha", distanceKm: 0 },
    factor: 0.98,
  },
  {
    id: "cuttack-od",
    city: "Cuttack",
    district: "Cuttack",
    state: "Odisha",
    pinCode: "753001",
    country: "India",
    tier: "tier3",
    isExactLiveMarket: false,
    nearestMarketHub: {
      id: "bhubaneswar-od",
      city: "Bhubaneswar",
      state: "Odisha",
      distanceKm: 28,
    },
    factor: 0.97,
  },

  // --- Assam & North East ---
  {
    id: "guwahati-as",
    city: "Guwahati",
    district: "Kamrup Metropolitan",
    state: "Assam",
    pinCode: "781001",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: true,
    nearestMarketHub: { id: "guwahati-as", city: "Guwahati", state: "Assam", distanceKm: 0 },
    factor: 1.08,
  },

  // --- Goa ---
  {
    id: "goa-ga",
    city: "Panaji / North Goa",
    district: "North Goa",
    state: "Goa",
    pinCode: "403001",
    country: "India",
    tier: "tier3",
    isExactLiveMarket: false,
    nearestMarketHub: { id: "mumbai-mh", city: "Mumbai", state: "Maharashtra", distanceKm: 580 },
    factor: 1.12,
  },

  // --- Chhattisgarh ---
  {
    id: "raipur-cg",
    city: "Raipur",
    district: "Raipur",
    state: "Chhattisgarh",
    pinCode: "492001",
    country: "India",
    tier: "tier2",
    isExactLiveMarket: true,
    nearestMarketHub: { id: "raipur-cg", city: "Raipur", state: "Chhattisgarh", distanceKm: 0 },
    factor: 0.96,
  },

  // --- Uttarakhand & Himachal ---
  {
    id: "dehradun-uk",
    city: "Dehradun",
    district: "Dehradun",
    state: "Uttarakhand",
    pinCode: "248001",
    country: "India",
    tier: "tier3",
    isExactLiveMarket: false,
    nearestMarketHub: { id: "delhi-dl", city: "New Delhi", state: "Delhi", distanceKm: 245 },
    factor: 1.05,
  },
  {
    id: "shimla-hp",
    city: "Shimla",
    district: "Shimla",
    state: "Himachal Pradesh",
    pinCode: "171001",
    country: "India",
    tier: "tier3",
    isExactLiveMarket: false,
    nearestMarketHub: { id: "chandigarh-pb", city: "Chandigarh", state: "Punjab", distanceKm: 115 },
    factor: 1.12,
  },

  // --- Jammu & Kashmir ---
  {
    id: "srinagar-jk",
    city: "Srinagar",
    district: "Srinagar",
    state: "Jammu and Kashmir",
    pinCode: "190001",
    country: "India",
    tier: "tier3",
    isExactLiveMarket: false,
    nearestMarketHub: { id: "chandigarh-pb", city: "Chandigarh", state: "Punjab", distanceKm: 560 },
    factor: 1.18,
  },
  {
    id: "other_city",
    city: "Other City / Town",
    district: "Custom Location",
    state: "India",
    country: "India",
    tier: "custom",
    isExactLiveMarket: false,
    nearestMarketHub: {
      id: "national",
      city: "Nearest Regional Hub",
      state: "India",
      distanceKm: 35,
    },
    factor: 1.0,
    isCustom: true,
  },
];

/** Index by id for fast lookups */
const LOCATION_BY_ID = new Map<string, LocationInfo>();
ALL_INDIA_LOCATIONS.forEach((l) => LOCATION_BY_ID.set(l.id, l));

/**
 * Searches across city, town, district, state, and pin codes.
 * If no exact match is found, returns matching prefix items or generates a custom location entry.
 */
export function searchIndianLocations(query: string | undefined | null): LocationInfo[] {
  const trimmed = (query ?? "").toString().trim().toLowerCase();
  if (!trimmed) {
    // Return standard popular hubs
    return ALL_INDIA_LOCATIONS.slice(0, 10);
  }

  // Exact PIN code query (5-6 digits)
  const isPin = /^\d{3,6}$/.test(trimmed);

  const matched = ALL_INDIA_LOCATIONS.filter((loc) => {
    if (isPin && loc.pinCode) {
      return loc.pinCode.startsWith(trimmed);
    }
    const haystack = [loc.city, loc.town || "", loc.district || "", loc.state, loc.pinCode || ""]
      .join(" ")
      .toLowerCase();

    return haystack.includes(trimmed);
  });

  if (matched.length > 0) {
    return matched.slice(0, 12);
  }

  // If user entered a custom town or city that isn't pre-indexed (e.g. "Bapatla", "Duvva", "Chilakaluripet"):
  // Create an on-the-fly custom Indian location
  const cleanCity = (query ?? "")
    .toString()
    .trim()
    .replace(/[^\w\s,-]/g, "");
  const customLocation: LocationInfo = {
    id: `custom-${cleanCity.toLowerCase().replace(/\s+/g, "-")}`,
    city: cleanCity,
    district: "Local District",
    state: "India (Specified Location)",
    country: "India",
    tier: "custom",
    isExactLiveMarket: false,
    nearestMarketHub: {
      id: "national",
      city: "Nearest District Market Hub",
      state: "India",
    },
    factor: 1.0,
    isCustom: true,
  };

  return [customLocation];
}

/** Predefined Other City fallback */
export const OTHER_CITY_LOCATION: LocationInfo = {
  id: "other_city",
  city: "Other City",
  district: "Regional Market Reference",
  state: "India",
  country: "India",
  tier: "custom",
  isExactLiveMarket: false,
  nearestMarketHub: {
    id: "national",
    city: "Nearest Major Market Reference",
    state: "India",
    distanceKm: 35,
  },
  factor: 1.0,
  isCustom: true,
};

/**
 * Resolves a location by its ID, with automatic custom handling.
 */
export function resolveLocation(locationId: string): LocationInfo {
  if (!locationId || locationId === "national") {
    return NATIONAL_LOCATION;
  }

  if (locationId === "other_city" || locationId === "other" || locationId === "other-city") {
    return OTHER_CITY_LOCATION;
  }

  const found = LOCATION_BY_ID.get(locationId);
  if (found) return found;

  // Check if legacy ID was passed (e.g. "hyderabad", "delhi_ncr")
  const legacyMap: Record<string, string> = {
    hyderabad: "hyderabad-ts",
    bengaluru: "bengaluru-ka",
    chennai: "chennai-tn",
    mumbai: "mumbai-mh",
    pune: "pune-mh",
    delhi_ncr: "delhi-dl",
    kolkata: "kolkata-wb",
    ahmedabad: "ahmedabad-gj",
  };

  if (legacyMap[locationId] && LOCATION_BY_ID.has(legacyMap[locationId])) {
    return LOCATION_BY_ID.get(legacyMap[locationId])!;
  }

  // Handle custom locations
  if (locationId.startsWith("custom-")) {
    const rawName = locationId.replace(/^custom-/, "").replace(/-/g, " ");
    const titleCase = rawName
      .split(" ")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");

    return {
      id: locationId,
      city: titleCase,
      district: "Local District",
      state: "India",
      country: "India",
      tier: "custom",
      isExactLiveMarket: false,
      nearestMarketHub: {
        id: "national",
        city: "Nearest District Market Hub",
        state: "India",
      },
      factor: 1.0,
      isCustom: true,
    };
  }

  return NATIONAL_LOCATION;
}
