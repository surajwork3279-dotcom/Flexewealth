export interface ServiceDeliverable {
  icon: string;
  title: string;
  summary: string;
  bullets: string[];
}

export interface ProcessStep {
  step: string;
  title: string;
  description: string;
}

export interface SimpleFaq {
  question: string;
  answer: string;
}

export interface ServiceDetail {
  slug: string;
  badge: string;
  title: string;
  subtitle: string;
  metaTitle: string;
  metaDescription: string;
  heroDescription: string;
  overview: string;
  idealFor: string[];
  deliverables: ServiceDeliverable[];
  processSteps: ProcessStep[];
  faqs: SimpleFaq[];
}

export interface PropertyHighlight {
  icon: string;
  title: string;
  description: string;
}

export interface PropertyDetail {
  slug: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  metaTitle: string;
  metaDescription: string;
  image: string;
  alt: string;
  heroDescription: string;
  corridors: string[];
  highlights: PropertyHighlight[];
  diligenceChecklist: string[];
  lifecycleStrategies: Array<{
    stage: string;
    title: string;
    description: string;
  }>;
  faqs: SimpleFaq[];
}

export const SERVICE_DETAILS: ServiceDetail[] = [
  {
    slug: "real-estate-investments",
    badge: "PILLAR 01",
    title: "Real Estate Investments",
    subtitle: "Strategic Transactions, Disciplined Entry & Structured Exit",
    metaTitle:
      "Real Estate Investments Advisory — Flexewealth | Gurugram & Delhi NCR",
    metaDescription:
      "Institutional deal structuring, strategic entry underwriting, and planned exit execution for Family Offices, HNIs, and Corporates in Gurugram & Delhi NCR.",
    heroDescription:
      "We treat every acquisition and disposition as a capital allocation decision—never a speculative bet. Before a single rupee is committed, we underwrite micro-market fundamentals, legal title hygiene, rental absorption, and exit liquidity.",
    overview:
      "Private and corporate real estate wealth is won or lost at entry pricing and exit timing. Unlike commission-driven agencies pushing developer inventory, Flexewealth operates with zero inventory bias—scanning Grade-A commercial floors, prime plotted land, and private institutional networks to lock in margin of safety from Day One.",
    idealFor: [
      "Family Offices",
      "High-Net-Worth Individuals (HNIs)",
      "Private & Strategic Investors",
      "NRI Capital Mandates",
    ],
    deliverables: [
      {
        icon: "gavel",
        title: "Institutional Deal Structuring & Closing",
        summary:
          "From initial term-sheet negotiation to final registration, we manage every stage of the transaction—coordinating legal title verification, technical audits, and regulatory compliance for a clean, frictionless close.",
        bullets: [
          "Commercial term-sheet negotiation, price benchmarking, and payment milestone structuring",
          "Coordination of 30-year chain-of-title audits, non-encumbrance checks, and RERA/DTCP compliance",
          "Technical site inspections, area verification, and authority No-Dues clearance",
          "End-to-end execution through Agreement to Sell, stamp duty planning, and conveyance deed registration",
        ],
      },
      {
        icon: "target",
        title: "Strategic Entry Advisory",
        summary:
          "Sourcing and underwriting high-conviction commercial and luxury residential opportunities at the right basis—ensuring your margin of safety is locked in on Day One.",
        bullets: [
          "Off-market and open-market deal sourcing across Gurugram and Delhi NCR growth corridors",
          "Cap-rate sensitivity modeling, rent-roll verification, and downside stress testing",
          "Micro-market infrastructure catalyst tracking and tenant demand absorption analysis",
          "Candid principal-level advisory—including clear guidance on when to walk away",
        ],
      },
      {
        icon: "exit_to_app",
        title: "Planned Exit Strategy",
        summary:
          "Real estate wealth is only realized upon a clean exit. We monitor market cycles and yield compression to time your disposition for maximum capital realization.",
        bullets: [
          "Ongoing portfolio mark-to-market reviews against yield compression cycles",
          "Pre-exit lease and documentation hygiene to maximize buyer bankability",
          "Confidential disposition mandates targeted at vetted institutional and HNI buyers",
          "Capital redeployment planning to seamlessly recycle realized equity into higher-IRR assets",
        ],
      },
    ],
    processSteps: [
      {
        step: "01",
        title: "Mandate & Risk Scoping",
        description:
          "Define capital allocation size, target IRR/yield profile, holding horizon, asset-class preference, and liquidity expectations in a direct consultation with the Principal.",
      },
      {
        step: "02",
        title: "Objective Market Screening",
        description:
          "Filter open-market and off-market opportunities across Gurugram and Delhi NCR, shortlisting only assets that pass strict basis and micro-market demand screens.",
      },
      {
        step: "03",
        title: "Legal, Technical & Financial Underwriting",
        description:
          "Run cap-rate modeling, title hygiene verification, tenant covenant review, and regulatory checks prior to earnest money commitment.",
      },
      {
        step: "04",
        title: "Negotiation & Frictionless Closing",
        description:
          "Structure optimal commercial terms, oversee documentation and statutory clearances, and close cleanly—transitioning directly into active monetization or stewardship.",
      },
    ],
    faqs: [
      {
        question:
          "How does Flexewealth source deals without developer inventory bias?",
        answer:
          "We do not operate as a volume channel partner tasked with offloading a single builder's unsold stock. Every mandate begins with your risk-return criteria, and we source objectively across primary, secondary, and private off-market channels.",
      },
      {
        question:
          "Can Flexewealth assist NRI and out-of-station investors remotely?",
        answer:
          "Yes. We coordinate video walkthroughs, third-party legal opinions, technical audits, Power of Attorney protocols, and local authority liaison so non-resident principals can execute acquisitions and exits with complete transparency.",
      },
    ],
  },
  {
    slug: "property-monetization",
    badge: "PILLAR 02",
    title: "Property Monetization",
    subtitle: "Turning Static Holdings into High-Performing Cash-Flow Engines",
    metaTitle:
      "Property Monetization Services — Flexewealth | Gurugram & Delhi NCR",
    metaDescription:
      "Maximize real estate IRR through Invest to Lease, Leased to Divest, and Divest to Reinvest monetization frameworks in Gurugram & Delhi NCR.",
    heroDescription:
      "Idle, under-rented, or poorly leased properties quietly drag down portfolio IRR. Our three-stage monetization framework converts static physical holdings into predictable, institutional-grade cash-flow engines.",
    overview:
      "Real estate delivers compounding returns only when cash flow, tenant credit quality, and exit valuation work together. Drawing on Flexettle's corporate occupier network and Flexespaces' active space-operations expertise, Flexewealth engineers every lease to enhance both current yield and future capital multiple.",
    idealFor: [
      "Commercial Floor Owners",
      "Family Offices Restructuring Legacy Assets",
      "Yield-Focused HNI Investors",
      "Corporates Monetizing Surplus Real Estate",
    ],
    deliverables: [
      {
        icon: "key",
        title: "Invest to Lease",
        summary:
          "Acquire raw, bare-shell, or under-utilized properties with high rental demand fundamentals, position them to Grade-A standards, and secure credible corporate or expatriate tenants for immediate, predictable cash flow.",
        bullets: [
          "Asset positioning and warm-shell/fit-out feasibility advisory to command top-quartile rents",
          "Targeted outreach to multinational corporations, GCCs, and vetted expatriate occupiers",
          "Institutional lease structuring: clear lock-in terms, security deposits, and escalation clauses",
          "End-to-end lease registration and smooth handover execution",
        ],
      },
      {
        icon: "assured_workload",
        title: "Leased to Divest",
        summary:
          "Package stabilized, income-generating properties—complete with strong tenant covenants, clean lock-in periods, and documented escalation clauses—to command premium valuations from yield-hungry buyers.",
        bullets: [
          "Transforming vacant or distressed units into bankable, rent-yielding investment products",
          "Structuring lease documentation specifically around incoming investor underwriting checklists",
          "Timing divestment immediately post-stabilization to capture maximum yield-multiple uplift",
          "Running discreet private placements to Family Offices, HNIs, and institutional buyers",
        ],
      },
      {
        icon: "autorenew",
        title: "Divest to Reinvest",
        summary:
          "Harvest mature or stagnant equity from low-yielding assets and strategically redeploy those proceeds into higher-growth corridors or higher-yielding commercial instruments.",
        bullets: [
          "Portfolio yield audit identifying stagnant, low-cap-rate, or management-heavy holdings",
          "Orderly liquidation planning to protect realized pricing without fire-sale signaling",
          "Capital rotation strategy targeting higher-yield commercial offices or emerging corridors",
          "Coordinated timeline alignment between disposition inflows and new acquisition closings",
        ],
      },
    ],
    processSteps: [
      {
        step: "01",
        title: "Asset Yield Diagnostic",
        description:
          "Benchmark current rent, vacancy drag, cap rate, and physical readiness against comparable Grade-A holdings in the exact micro-market.",
      },
      {
        step: "02",
        title: "Monetization Blueprint",
        description:
          "Select the optimal path—Invest to Lease, Leased to Divest, or Divest to Reinvest—backed by projected net cash flow and exit valuation math.",
      },
      {
        step: "03",
        title: "Tenant Placement & Lease Structuring",
        description:
          "Source credible corporate or institutional tenants and lock in clean lock-ins, escalations, deposit protections, and registered agreements.",
      },
      {
        step: "04",
        title: "Stabilization or Capital Rotation",
        description:
          "Transition stabilized assets into proactive ongoing management or execute a premium yield-based divestment to recycle equity.",
      },
    ],
    faqs: [
      {
        question:
          "Why does Leased-to-Divest command a higher price than selling vacant?",
        answer:
          "Vacant properties attract discount-oriented buyers pricing in fit-out cost and leasing risk. Stabilized assets with vetted corporate tenants, registered deeds, and locked-in cash flows trade on tighter yield multiples to institutional and HNI capital.",
      },
      {
        question:
          "Can Flexewealth take over an already-owned vacant commercial property?",
        answer:
          "Yes. Many mandates start with an existing idle or under-performing asset. We audit its physical readiness, reposition it for corporate occupiers, secure a high-quality lease, and either manage it long term or package it for divestment.",
      },
    ],
  },
  {
    slug: "property-management",
    badge: "PILLAR 03",
    title: "Property Management",
    subtitle: "Protecting Asset Value & Representing Occupancy Interests",
    metaTitle:
      "Property Management & Tenant Representation — Flexewealth | Gurugram",
    metaDescription:
      "Proactive property upkeep, preventive maintenance, compliance oversight, and conflict-free corporate tenant representation in Gurugram & Delhi NCR.",
    heroDescription:
      "Physical assets deteriorate—and rental yields silently erode—without disciplined, on-ground stewardship. Flexewealth serves as your dedicated custodian for asset upkeep and your conflict-free advocate in corporate tenant representation.",
    overview:
      "Deferred maintenance leads to tenant frustration, avoidable vacancy gaps, and steep resale discounts. Backed by hands-on operational discipline from Flexespaces and corporate advisory reach from Flexettle, we manage every physical, vendor, regulatory, and occupancy detail under strict conflict-free mandates.",
    idealFor: [
      "Busy HNI & NRI Property Owners",
      "Multi-Property Family Offices",
      "Multinational Corporate Occupiers",
      "Growing Enterprises in Delhi NCR",
    ],
    deliverables: [
      {
        icon: "engineering",
        title: "Proactive Property Upkeep",
        summary:
          "Comprehensive asset care including preventive maintenance, facility inspections, vendor supervision, society/authority liaison, and compliance upkeep—preserving your property’s physical premium and resale value.",
        bullets: [
          "Scheduled quarterly technical inspections with photographic condition & MEP reports",
          "Pre-vetted vendor supervision for HVAC, electrical, waterproofing, and civil repairs with transparent billing",
          "RWA, developer facility management, and local municipal/authority compliance liaison",
          "Proactive lease milestone tracking, rent escalation enforcement, and renewal management",
        ],
      },
      {
        icon: "handshake",
        title: "Conflict-Free Tenant Representation",
        summary:
          "Conflict-free advocacy for corporate and institutional occupiers. From space discovery and comparative financial modeling to lease negotiation, lock-in structuring, and renewal management, we protect the tenant’s operational and financial interests at the table.",
        bullets: [
          "Strict fiduciary separation—never representing both landlord and tenant on the same transaction",
          "Comprehensive micro-market space discovery across Cyber City, Golf Course Road, and NCR hubs",
          "Total occupancy cost modeling (base rent, CAM, parking, fit-out amortization, rent-free windows)",
          "Lease renewal, expansion, consolidation, and exit-handover negotiation",
        ],
      },
    ],
    processSteps: [
      {
        step: "01",
        title: "Asset Onboarding & Baseline Audit",
        description:
          "Conduct a comprehensive physical, legal, and lease-document audit to establish a clear baseline condition report and compliance calendar.",
      },
      {
        step: "02",
        title: "Preventive Care & SLA Setup",
        description:
          "Establish scheduled inspection cycles, vetted vendor escalation paths, and clear approval thresholds so routine upkeep runs hands-free.",
      },
      {
        step: "03",
        title: "Active Tenant & Authority Liaison",
        description:
          "Serve as the single accountable point of contact for tenants, RWAs, building facility teams, and municipal authorities.",
      },
      {
        step: "04",
        title: "Quarterly Reporting & Renewal Alignment",
        description:
          "Deliver concise quarterly asset health and rent-roll updates while proactively managing escalations and renewals months ahead of expiry.",
      },
    ],
    faqs: [
      {
        question:
          "How do you prevent conflicts of interest between landlord upkeep and tenant representation?",
        answer:
          "Every mandate is ring-fenced in writing. When we represent a corporate occupier under Tenant Representation, we advocate exclusively for the tenant and never accept conflicting landlord-side mandates on the same transaction.",
      },
      {
        question:
          "How do you handle urgent maintenance issues for NRI or out-of-city owners?",
        answer:
          "We operate with pre-agreed expenditure thresholds and vetted local vendors in Gurugram, resolving urgent MEP or tenant issues promptly with photographic before-and-after documentation and transparent invoices.",
      },
    ],
  },
];

export const PROPERTY_DETAILS: PropertyDetail[] = [
  {
    slug: "commercial-office-institutional",
    eyebrow: "ASSET CLASS 01",
    title: "Commercial Office & Institutional",
    subtitle: "Grade-A Workspaces, Pre-Leased Floors & Corporate Assets",
    metaTitle:
      "Commercial Office & Institutional Real Estate — Flexewealth | Gurugram",
    metaDescription:
      "Acquisition, pre-leased monetization, and active asset management for Grade-A commercial office and institutional properties in Gurugram & Delhi NCR.",
    image: "/images/commercial-office.jpg",
    alt: "Commercial Office and Institutional real estate in Gurugram",
    heroDescription:
      "Grade-A commercial office floors and institutional buildings represent the core yield engine of sophisticated private portfolios in Gurugram—combining steady corporate rental cash flows with long-term capital appreciation.",
    corridors: [
      "Golf Course Road",
      "DLF Cyber City",
      "Golf Course Extension Road",
      "MG Road & Sector 44",
      "Udyog Vihar & NH-48",
      "Noida-Greater Noida Expressway",
    ],
    highlights: [
      {
        icon: "apartment",
        title: "Grade-A Tenant Covenants",
        description:
          "Focus on IT/ITeS leaders, Global Capability Centres (GCCs), financial institutions, and Fortune 500 occupiers that anchor predictable long-term rent rolls.",
      },
      {
        icon: "monitoring",
        title: "Yield & Cap-Rate Discipline",
        description:
          "Every commercial floor is underwritten on net effective yield, CAM efficiency, parking ratios, and realistic re-leasing downtime—never inflated headline rents.",
      },
      {
        icon: "assured_workload",
        title: "Pre-Leased & Bare-Shell Flexibility",
        description:
          "Advisory spanning turnkey pre-leased floors for immediate yield as well as bare-shell acquisitions repositioned via our Invest-to-Lease and Leased-to-Divest cycles.",
      },
      {
        icon: "verified_user",
        title: "Building & Statutory Hygiene",
        description:
          "Rigorous verification of Occupation Certificates (OC), fire NOCs, developer maintenance standards, and lease deed registrations before commitment.",
      },
    ],
    diligenceChecklist: [
      "Verification of Occupation Certificate (OC), Completion Certificate, and active Fire Safety NOC",
      "Audit of existing lease deed registration, lock-in period, security deposit transfer, and escalation schedule",
      "Tenant credit and business continuity assessment alongside micro-market vacancy benchmarking",
      "Efficiency ratio check (carpet-to-super-area), HVAC/power backup infrastructure, and dedicated parking allocation",
      "Reconciliation of CAM charges, sinking funds, property tax, and developer No-Dues certificates",
    ],
    lifecycleStrategies: [
      {
        stage: "ACQUIRE",
        title: "Basis-Protected Entry",
        description:
          "Underwrite commercial floors at disciplined per-sq-ft and cap-rate entry points in supply-constrained Grade-A micro-markets.",
      },
      {
        stage: "MONETIZE",
        title: "Corporate Tenant Placement",
        description:
          "Leverage Flexettle's corporate occupier pipeline to minimize vacancy, negotiate institutional lock-ins, and lift exit multiples.",
      },
      {
        stage: "STEWARD",
        title: "Active Upkeep & Renewals",
        description:
          "Manage quarterly MEP audits, building facility coordination, escalation notices, and timely lease renewals or structured exits.",
      },
    ],
    faqs: [
      {
        question:
          "Should I acquire a pre-leased commercial office or a bare-shell unit?",
        answer:
          "Pre-leased Grade-A units suit capital seeking immediate, predictable cash flow from Day One. Bare-shell or vacant units can unlock stronger IRR when acquired at the right basis and stabilized through our Invest-to-Lease framework.",
      },
      {
        question:
          "What lease tenure and escalation terms are typical in Gurugram Grade-A offices?",
        answer:
          "Institutional corporate leases typically follow a 3+3+3 (9-year) structure with a 3-year initial lock-in and 15% rent escalation every three years (or 5% annually), backed by 3 to 6 months of refundable security deposit.",
      },
    ],
  },
  {
    slug: "residential-plots-land",
    eyebrow: "ASSET CLASS 02",
    title: "Residential Plots & Land",
    subtitle: "Freehold Plotted Enclaves, Builder Floors & Strategic Land",
    metaTitle:
      "Residential Plots & Land Advisory — Flexewealth | Gurugram & Delhi NCR",
    metaDescription:
      "Title-verified freehold residential plots, gated plotted developments, and strategic land parcels across Gurugram and Delhi NCR.",
    image: "/images/residential-plots.jpg",
    alt: "Residential Plots and Land in Gurugram and Delhi NCR",
    heroDescription:
      "Scarce, well-located freehold residential plots and gated plotted enclaves remain one of Delhi NCR's most resilient multi-decade wealth preservation vehicles—provided title hygiene, licensing, and bankability are verified upfront.",
    corridors: [
      "DLF Phases I–V",
      "Sushant Lok & South City",
      "Golf Course Extension Road",
      "Dwarka Expressway",
      "New Gurugram & Sohna Corridor",
      "South Delhi Prime Enclaves",
    ],
    highlights: [
      {
        icon: "fact_check",
        title: "30-Year Title & Mutation Hygiene",
        description:
          "Zero compromise on legal clarity: unbroken conveyance chains, clean Jamabandi/Intekal mutation records, and non-encumbrance verification before any advance.",
      },
      {
        icon: "map",
        title: "Zoning, FAR & Development Potential",
        description:
          "Underwriting of sanctioned Floor Area Ratio (FAR), stilt-plus-four floor rules, corner/park orientation, and approach road widths that govern long-term value.",
      },
      {
        icon: "account_balance",
        title: "Exit Liquidity & Bankability",
        description:
          "We prioritize HSVP/DTCP-licensed colonies and Tier-1 bank-mortgageable plots so your holding retains deep resale liquidity across market cycles.",
      },
      {
        icon: "construction",
        title: "Development & Monetization Optionality",
        description:
          "Advisory on holding raw freehold land for appreciation versus structured development or luxury residential floor monetization.",
      },
    ],
    diligenceChecklist: [
      "Unbroken 30-year chain of conveyance deeds, mutation entries, and litigation/non-encumbrance search",
      "DTCP / HSVP / RERA licensing verification and master-plan residential zoning conformity",
      "Physical site boundary demarcation matched against approved colony layout and road width plans",
      "Formal No-Dues clearance for EDC/IDC, municipal property tax, water/sewerage, and RWA dues",
      "Tier-1 bank mortgageability check to validate future resale depth and buyer financing",
    ],
    lifecycleStrategies: [
      {
        stage: "ACQUIRE",
        title: "Clean-Title Sourcing",
        description:
          "Source verified freehold plots in established and emerging Gurugram enclaves while filtering out legally ambiguous or illiquid parcels.",
      },
      {
        stage: "MONETIZE",
        title: "Strategic Value Unlocking",
        description:
          "Evaluate hold-for-appreciation versus built-up residential leasing or planned divestment into peak infrastructure cycles.",
      },
      {
        stage: "STEWARD",
        title: "Physical & Compliance Protection",
        description:
          "Maintain boundary security, periodic site inspections, property tax filings, and society/authority record continuity.",
      },
    ],
    faqs: [
      {
        question:
          "Why does Flexewealth emphasize bankability when evaluating residential plots?",
        answer:
          "Even if you acquire a plot with 100% equity, future buyers frequently rely on Tier-1 home/plot loans. Bankable plots attract a significantly wider buyer pool and achieve cleaner, faster exits.",
      },
      {
        question:
          "Do you oversee physical protection and authority compliance for vacant plots?",
        answer:
          "Yes. Under our Property Management mandate, we conduct periodic physical inspections, oversee boundary wall upkeep, and track municipal dues and society records for remote and NRI owners.",
      },
    ],
  },
  {
    slug: "farms-resorts",
    eyebrow: "ASSET CLASS 03",
    title: "Farms & Resorts",
    subtitle: "Private Luxury Estates, Aravalli Retreats & Hospitality Land",
    metaTitle:
      "Farms & Resorts Real Estate Advisory — Flexewealth | Gurugram & NCR",
    metaDescription:
      "Acquisition, compliance screening, luxury estate monetization, and ongoing upkeep for farmhouses and boutique resorts in Gurugram & Delhi NCR.",
    image: "/images/farms-resorts.jpg",
    alt: "Luxury Farms and Resorts in Gurugram and Delhi NCR",
    heroDescription:
      "Curated luxury farmhouse estates and boutique resort retreats across South Gurugram, the Aravalli foothills, and South Delhi NCR offer unmatched lifestyle permanence alongside disciplined land-bank appreciation and selective hospitality yield.",
    corridors: [
      "Aravalli Foothills & Gwal Pahari",
      "Sohna & Damdama Belt",
      "Chhatarpur & Westend Greens",
      "Pachgaon & Tauru Greens",
      "Manesar & NH-48 Retreat Belt",
      "Delhi-Jaipur Highway Corridor",
    ],
    highlights: [
      {
        icon: "eco",
        title: "Environmental & Land-Use Clarity",
        description:
          "Strict screening against Aravalli notification zones, PLPA restrictions, forest boundaries, and permitted agricultural/eco-tourism land use before acquisition.",
      },
      {
        icon: "villa",
        title: "Legacy & Lifestyle Estate Selection",
        description:
          "Discreet sourcing of private gated farm estates with mature landscaping, reliable water/power infrastructure, and clean all-weather approach roads.",
      },
      {
        icon: "payments",
        title: "Boutique Hospitality & Retreat Monetization",
        description:
          "Structuring select estates for curated corporate offsites, long-stay executive retreats, or boutique resort operator leases to offset holding costs and generate yield.",
      },
      {
        icon: "shield_lock",
        title: "Absolute Discretion & On-Ground Care",
        description:
          "Confidential transaction handling for Family Offices and HNIs, paired with reliable caretaker supervision, landscaping, and utility upkeep.",
      },
    ],
    diligenceChecklist: [
      "Revenue record verification (Jamabandi, Khasra/Khatoni, Aks Shajra) and clear demarcation",
      "Screening for Aravalli / PLPA / Forest Department notifications and green-belt compliance",
      "Approach road legal right-of-way (Rasta) verification and electricity/borewell permissions",
      "Structural, boundary, and water-table evaluation for existing farmhouse or resort builds",
      "Assessment of CLU (Change of Land Use) / eco-tourism policy eligibility where commercial hospitality is planned",
    ],
    lifecycleStrategies: [
      {
        stage: "ACQUIRE",
        title: "Compliance-First Estate Sourcing",
        description:
          "Identify rare, legally clean farmhouses and resort parcels with genuine privacy, strong connectivity, and long-term appreciation drivers.",
      },
      {
        stage: "MONETIZE",
        title: "Curated Yield Structuring",
        description:
          "Position suitable estates for vetted hospitality operators, executive stays, or high-value private leases without compromising asset exclusivity.",
      },
      {
        stage: "STEWARD",
        title: "Estate Maintenance & Oversight",
        description:
          "Manage landscaping vendors, caretaker accountability, utility compliance, and preventive upkeep so your retreat remains guest-ready year-round.",
      },
    ],
    faqs: [
      {
        question:
          "What is the biggest legal risk when buying a farmhouse or resort parcel near Gurugram?",
        answer:
          "Land-use restrictions—particularly Aravalli/PLPA notifications, unclear agricultural revenue demarcation, or informal approach roads. Our due-diligence protocol screens these strictly before commercial negotiations advance.",
      },
      {
        question:
          "Can a private farmhouse generate recurring income without losing exclusivity?",
        answer:
          "Yes. Select estates can be structured for low-footprint corporate leadership offsites, long-term diplomatic/expat leases, or curated hospitality partnerships that preserve physical standards while generating cash flow.",
      },
    ],
  },
];

export function getServiceBySlug(slug: string): ServiceDetail | undefined {
  return SERVICE_DETAILS.find((s) => s.slug === slug);
}

export function getPropertyBySlug(slug: string): PropertyDetail | undefined {
  return PROPERTY_DETAILS.find((p) => p.slug === slug);
}
