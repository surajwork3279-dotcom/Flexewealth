export interface MandateCard {
  id: string;
  icon: string;
  title: string;
  detail: string;
}

export interface ServiceSubItem {
  icon: string;
  title: string;
  description: string;
  textBalance?: boolean;
}

export interface ServicePillar {
  slug: string;
  badge: string;
  title: string;
  subtitle: string;
  description: string;
  items: ServiceSubItem[];
}

export interface AssetClassItem {
  slug: string;
  title: string;
  image: string;
  alt: string;
}

export interface WhyFlexwealthItem {
  icon: string;
  title: string;
  description: string;
  emphasizeWalkAway?: boolean;
}

export interface EcosystemItem {
  icon: string;
  badge: string;
  title: string;
  description: string;
  href: string;
  linkLabel: string;
  featured?: boolean;
}

export interface FaqItem {
  question: string;
  defaultOpen?: boolean;
  answerParts: Array<{ text: string; strong?: boolean }>;
}

export interface JournalPost {
  id: string;
  slug: string;
  category: string;
  readTime: string;
  publishedDate: string;
  author: string;
  authorRole: string;
  image: string;
  alt: string;
  title: string;
  excerpt: string;
  expandedNote: string;
  sections: Array<{
    heading: string;
    paragraphs: string[];
    bullets?: string[];
  }>;
  keyTakeaway: string;
}

export const WHATSAPP_URL =
  "https://api.whatsapp.com/send?phone=919899557876&text=Hi+there%2C+I+want+to+know+about+your+services%21";

export const ECOSYSTEM_URLS = {
  flexettle: "https://flexettle.com/",
  flexespace: "https://flexespaces.com/",
  flexwealth: "https://flexewealth.com/",
} as const;

export const CLIENT_MANDATES: MandateCard[] = [
  {
    id: "mandate-detail-1",
    icon: "account_balance",
    title: "Family Offices",
    detail:
      "Resilient, income-producing Grade-A allocations and legacy portfolio restructuring focused on downside protection, clean compliance, and multi-decade capital appreciation.",
  },
  {
    id: "mandate-detail-2",
    icon: "person_check",
    title: "High-Net-Worth Individuals (HNIs)",
    detail:
      "Hands-free asset selection, corporate tenant placement, proactive upkeep, and planned exits so your properties compound without consuming your calendar.",
  },
  {
    id: "mandate-detail-3",
    icon: "trending_up",
    title: "Private & Strategic Investors",
    detail:
      "Thesis-driven entry across market cycles, yield stabilization through blue-chip leasing, and disciplined divestments to recycle capital into higher-IRR assets.",
  },
  {
    id: "mandate-detail-4",
    icon: "corporate_fare",
    title: "Corporates & Enterprises",
    detail:
      "Conflict-free tenant representation, commercial footprint acquisition, and monetization of surplus corporate real estate with strict compliance clarity.",
  },
];

export const SERVICE_PILLARS: ServicePillar[] = [
  {
    slug: "real-estate-investments",
    badge: "PILLAR 01",
    title: "Real Estate Investments",
    subtitle: "Strategic Transactions, Disciplined Entry & Structured Exit",
    description:
      "We treat every real estate acquisition and disposition as a capital allocation decision—never a speculative bet. Before recommending any asset, we evaluate micro-market fundamentals, infrastructure catalysts, legal title hygiene, and realistic exit liquidity.",
    items: [
      {
        icon: "gavel",
        title: "Institutional Deal Structuring & Closing",
        description:
          "From initial term-sheet negotiation to final registration, we manage every stage of the transaction—coordinating legal title verification, technical audits, and regulatory compliance for a clean, frictionless close.",
      },
      {
        icon: "target",
        title: "Strategic Entry Advisory",
        description:
          "Sourcing and underwriting high-conviction commercial and luxury residential opportunities at the right basis—ensuring your margin of safety is locked in on Day One.",
        textBalance: true,
      },
      {
        icon: "exit_to_app",
        title: "Planned Exit Strategy",
        description:
          "Real estate wealth is only realized upon a clean exit. We monitor market cycles and yield compression to time your disposition for maximum capital realization.",
      },
    ],
  },
  {
    slug: "property-monetization",
    badge: "PILLAR 02",
    title: "Property Monetization",
    subtitle: "Turning Static Holdings into High-Performing Cash-Flow Engines",
    description:
      "Idle or under-optimized property drags down portfolio IRR. Our three-stage monetization framework ensures your capital is continuously working at peak efficiency.",
    items: [
      {
        icon: "key",
        title: "Invest to Lease",
        description:
          "Acquire raw, bare-shell, or under-utilized properties with high rental demand fundamentals, position them to Grade-A standards, and secure credible corporate or expatriate tenants for immediate, predictable cash flow.",
      },
      {
        icon: "assured_workload",
        title: "Leased to Divest",
        description:
          "Package stabilized, income-generating properties—complete with strong tenant covenants, clean lock-in periods, and documented escalation clauses—to command premium valuations from yield-hungry buyers.",
      },
      {
        icon: "autorenew",
        title: "Divest to Reinvest",
        description:
          "Harvest mature or stagnant equity from low-yielding assets and strategically redeploy those proceeds into higher-growth corridors or higher-yielding commercial instruments.",
      },
    ],
  },
  {
    slug: "property-management",
    badge: "PILLAR 03",
    title: "Property Management",
    subtitle: "Protecting Asset Value & Representing Occupancy Interests",
    description:
      "Physical assets deteriorate—and yields erode—without active, professional oversight. We act as your dedicated on-ground custodian and commercial representative.",
    items: [
      {
        icon: "engineering",
        title: "Proactive Property Upkeep",
        description:
          "Comprehensive asset care including preventive maintenance, facility inspections, vendor supervision, society/authority liaison, and compliance upkeep—preserving your property’s physical premium and resale value.",
      },
      {
        icon: "handshake",
        title: "Tenant Representation",
        description:
          "Conflict-free advocacy for corporate and institutional occupiers. From space discovery and comparative financial modeling to lease negotiation, lock-in structuring, and renewal management, we protect the tenant’s operational and financial interests at the table.",
      },
    ],
  },
];

export const ASSET_CLASSES: AssetClassItem[] = [
  {
    slug: "commercial-office-institutional",
    title: "Commercial Office & Institutional",
    image: "/images/commercial-office.jpg",
    alt: "Commercial Office and Institutional real estate",
  },
  {
    slug: "residential-plots-land",
    title: "Residential Plots & Land",
    image: "/images/residential-plots.jpg",
    alt: "Residential Plots and Land",
  },
  {
    slug: "farms-resorts",
    title: "Farms & Resorts",
    image: "/images/farms-resorts.jpg",
    alt: "Farms and Resorts",
  },
];

export const WHY_FLEXWEALTH: WhyFlexwealthItem[] = [
  {
    icon: "supervisor_account",
    title: "Direct Principal Accountability",
    description:
      "Every mandate is led directly by the founder—not delegated to junior relationship managers. You receive candid advice, including telling you when to walk away from a deal that doesn't meet strict risk-reward thresholds.",
    emphasizeWalkAway: true,
  },
  {
    icon: "fact_check",
    title: "Data & Due-Diligence First",
    description:
      "Every recommendation is backed by micro-market rent benchmarks, cap-rate sensitivity analysis, absorption trends, and strict title/compliance screening before a single rupee is committed.",
  },
  {
    icon: "balance",
    title: "Zero Inventory Bias",
    description:
      "We are not tied to offloading a single developer’s unsold stock. We scan the open market and private networks objectively to match the exact risk, tenure, and yield profile of your mandate.",
  },
  {
    icon: "shield_lock",
    title: "Absolute Discretion & Confidentiality",
    description:
      "Family Offices and HNIs value privacy above all else. Every portfolio review, acquisition mandate, and divestment conversation is handled under strict confidentiality protocols.",
  },
];

export const ECOSYSTEM_PILLARS: EcosystemItem[] = [
  {
    icon: "domain",
    badge: "Corporate Advisory",
    title: "Flexettle",
    description:
      "Our corporate real estate advisory practice—serving multinational enterprises, corporate occupiers, and expatriate leaders across Gurugram and Delhi NCR with commercial leasing and workplace strategy.",
    href: ECOSYSTEM_URLS.flexettle,
    linkLabel: "Visit Flexettle",
  },
  {
    icon: "corporate_fare",
    badge: "Managed Spaces",
    title: "Flexespaces",
    description:
      "Our active space-operations arm—managing and running co-working offices and co-living residences day to day, giving us hands-on mastery over occupancy, tenant experience, and asset upkeep.",
    href: ECOSYSTEM_URLS.flexespace,
    linkLabel: "Visit Flexespaces",
  },
  {
    icon: "account_balance",
    badge: "Portfolio Management",
    title: "Flexewealth",
    description:
      "Our dedicated portfolio stewardship practice—combining Flexettle’s corporate intelligence and Flexespaces’ operational discipline to compound private and corporate real estate wealth.",
    href: ECOSYSTEM_URLS.flexwealth,
    linkLabel: "Visit Flexewealth",
    featured: true,
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    question:
      "Q1: How is Flexewealth different from a traditional real estate broker or property dealer?",
    defaultOpen: true,
    answerParts: [
      {
        text: "Traditional brokers focus on closing isolated transactions and moving on. Flexewealth operates as a full-lifecycle portfolio manager—aligning entry price, lease structure, physical asset upkeep, and eventual divestment into one cohesive financial strategy tailored to your yield and liquidity goals.",
      },
    ],
  },
  {
    question:
      "Q2: What minimum portfolio size or ticket size do you work with?",
    answerParts: [
      {
        text: "We work across single marquee assets as well as multi-property mandates for HNIs, Family Offices, Investors, and Corporates. During our initial 30-minute video call, we assess fit based on asset quality and strategic alignment rather than arbitrary volume quotas.",
      },
    ],
  },
  {
    question:
      'Q3: What does "Invest to Lease, Leased to Divest, and Divest to Reinvest" mean in practice?',
    answerParts: [
      { text: "It is our signature monetization cycle. " },
      { text: "Invest to Lease", strong: true },
      {
        text: " focuses on acquiring high-demand assets and placing quality corporate/expat tenants for steady rental yield. ",
      },
      { text: "Leased to Divest", strong: true },
      {
        text: " packages a tenanted, income-producing property to attract premium valuation from buyers seeking immediate cash flow. ",
      },
      { text: "Divest to Reinvest", strong: true },
      {
        text: " helps owners exit mature or low-yield properties and redeploy capital into higher-performing opportunities.",
      },
    ],
  },
  {
    question: "Q4: Do you represent landlords or tenants?",
    answerParts: [
      {
        text: "Both—under strictly separated, conflict-free mandates. Under ",
      },
      { text: "Property Upkeep & Monetization", strong: true },
      {
        text: ", we represent asset owners to maximize yield and physical asset health. Under ",
      },
      { text: "Tenant Representation", strong: true },
      {
        text: ", we exclusively advocate for corporate occupiers to secure optimal workspaces, commercial terms, and compliance protection.",
      },
    ],
  },
  {
    question: "Q5: Which geographies does Flexewealth cover?",
    answerParts: [
      {
        text: "Our core on-ground execution and deep micro-market intelligence are centered in ",
      },
      { text: "Gurugram and Delhi NCR", strong: true },
      {
        text: ", serving domestic as well as NRI, expatriate, and multinational corporate capital investing or operating in the region.",
      },
    ],
  },
];

export const JOURNAL_POSTS: JournalPost[] = [
  {
    id: "blog-detail-1",
    slug: "why-leased-to-divest-beats-selling-a-vacant-property",
    category: "Yield Strategy",
    readTime: "5 min read",
    publishedDate: "December 2026",
    author: "Suraj Sharma",
    authorRole: "Founder & Principal Portfolio Manager",
    image: "/images/commercial-office.jpg",
    alt: "Commercial office towers in Gurugram",
    title: 'Why "Leased-to-Divest" Beats Selling a Vacant Property',
    excerpt:
      "How locking in a strong corporate tenant and clean lease terms before selling can lift your final exit valuation.",
    expandedNote:
      "Buyers pay a premium for predictable cash flow. When a property comes with a vetted tenant, clear lock-in period, and documented rent escalations, you shift the conversation from square-foot rates to yield multiples.",
    sections: [
      {
        heading: "Shifting from Square-Foot Pricing to Yield Valuation",
        paragraphs: [
          "When an owner puts a vacant commercial floor or bare-shell office on the market in Gurugram, buyers inevitably anchor negotiations around distressed replacement cost and perceived holding risk. Every month the unit sits empty erodes bargaining power and invites opportunistic discounting.",
          "By contrast, a property stabilized under our Leased-to-Divest mandate changes the buyer profile entirely. Instead of competing for speculative buyers, the asset becomes eligible for Family Offices, NRI investors, and yield-mandated acquirers who price real estate as a fixed-income instrument backed by physical collateral.",
        ],
      },
      {
        heading: "The Three Lease Covenants That Drive Exit Multiples",
        paragraphs: [
          "Not all leases create equal valuation uplift. Institutional and HNI buyers scrutinize the underlying paper with the same discipline applied to corporate credit:",
        ],
        bullets: [
          "Tenant Covenant Quality: Multinational enterprises, funded GCCs, and established corporate occupiers compress exit cap rates meaningfully compared to unrated tenants.",
          "Lock-in & Tenure Hygiene: A fresh 3-year lock-in within a 9-year lease structure gives incoming buyers clear visibility on uninterrupted cash flows.",
          "Escalation & Deposit Clarity: Documented 15% three-year (or 5% annual) escalations, clean security deposit transfer mechanics, and registered lease deeds remove closing friction.",
        ],
      },
      {
        heading: "Timing the Exit Window",
        paragraphs: [
          "The optimal divestment window opens immediately after lease registration and the first two quarters of clean rent remittance. At that point, capital expenditure risk is behind the asset, lease tenure is near its maximum, and the seller captures both rental income during stabilization and cap-rate compression at exit.",
        ],
      },
    ],
    keyTakeaway:
      "Treating leasing as a deliberate pre-exit value-creation step—rather than an afterthought—consistently outperforms vacant liquidation on both net realization and closing certainty.",
  },
  {
    id: "blog-detail-2",
    slug: "5-title-and-compliance-checks-before-buying-land-in-ncr",
    category: "Due Diligence",
    readTime: "4 min read",
    publishedDate: "December 2026",
    author: "Suraj Sharma",
    authorRole: "Founder & Principal Portfolio Manager",
    image: "/images/residential-plots.jpg",
    alt: "Prime residential plots and land in Delhi NCR",
    title: "5 Title & Compliance Checks Before Buying Land in NCR",
    excerpt:
      "A straightforward checklist to verify ownership records, zoning approvals, and exit liquidity before committing capital.",
    expandedNote:
      "From chain-of-title verification and RERA status to local authority dues and access road clearances, catching a compliance gap before signing saves years of legal friction later.",
    sections: [
      {
        heading: "Why Title Hygiene Precedes Price Negotiation",
        paragraphs: [
          "In Delhi NCR, land and plotted residential developments can compound strongly over multi-year cycles—yet an overlooked title defect or zoning ambiguity can lock up capital indefinitely. At Flexewealth, legal and technical verification always runs ahead of earnest money commitments.",
        ],
      },
      {
        heading: "The Five Non-Negotiable Verification Gates",
        paragraphs: [
          "Before advancing any land or plotted acquisition in Gurugram or surrounding NCR corridors, our underwriting protocol audits five distinct layers:",
        ],
        bullets: [
          "1. Unbroken 30-Year Chain of Title: Trace conveyance deeds, mutation entries (Jamabandi / Intekal), and non-encumbrance certificates to confirm zero litigation or undisclosed co-ownership claims.",
          "2. Licensing & Zoning Alignment: Verify DTCP / HSVP / RERA registration status, master-plan land use conformity, and sanctioned FAR / ground coverage norms.",
          "3. Local Authority & Society Dues: Obtain formal No Dues Certificates covering EDC/IDC, property tax, water/sewer charges, and RWA maintenance accounts.",
          "4. Physical Demarcation & Access Road Width: Cross-check actual site boundaries against approved layout plans and verify legal right-of-way for approach roads.",
          "5. Exit Liquidity Audit: Evaluate bankability (whether Tier-1 banks will mortgage the plot for future buyers), as mortgageability directly determines your future resale pool.",
        ],
      },
    ],
    keyTakeaway:
      "A clean discount never compensates for a cloudy title. Walking away from a non-compliant plot protects both principal and future liquidity.",
  },
  {
    id: "blog-detail-3",
    slug: "how-proactive-upkeep-protects-your-rental-yield",
    category: "Asset Care",
    readTime: "6 min read",
    publishedDate: "November 2026",
    author: "Suraj Sharma",
    authorRole: "Founder & Principal Portfolio Manager",
    image: "/images/asset-care-facade.jpg",
    alt: "Modern commercial building facade",
    title: "How Proactive Upkeep Protects Your Rental Yield",
    excerpt:
      "Why regular inspections, fast vendor resolution, and tenant care keep your property commanding top-tier rents.",
    expandedNote:
      "Well-maintained properties renew faster and experience fewer vacancy gaps. Treating physical upkeep as an ongoing financial discipline directly preserves both annual cash flow and resale value.",
    sections: [
      {
        heading: "The Hidden IRR Cost of Deferred Maintenance",
        paragraphs: [
          "Many private landlords treat property maintenance as a reactive expense—intervening only after a tenant escalates an HVAC breakdown, water seepage issue, or electrical fault. Over a five-year hold, this reactive posture quietly erodes portfolio returns.",
          "A single avoidable two-month vacancy caused by a frustrated corporate tenant choosing not to renew erases roughly 16% of annual gross rental income—far exceeding the cost of scheduled preventive care.",
        ],
      },
      {
        heading: "Institutional Stewardship in Daily Practice",
        paragraphs: [
          "Drawing on our operational experience across managed workspaces and residences through Flexespaces, our Property Management mandate structures upkeep around measurable discipline:",
        ],
        bullets: [
          "Quarterly Technical Inspections: Documented photo audits covering MEP systems, waterproofing, fire-safety readiness, and facade/common-area standards.",
          "Pre-Vetted Vendor SLAs: Fast turnaround on repairs with transparent cost benchmarking and zero mark-up opacity.",
          "Tenant Relationship Continuity: Proactive check-ins six to nine months prior to lock-in expiry to align renewal escalations smoothly and minimize downtime.",
          "Authority & Compliance Tracking: Timely filing of statutory renewals, society reconciliations, and insurance coverage updates.",
        ],
      },
    ],
    keyTakeaway:
      "Physical upkeep is not an administrative chore—it is yield protection. Assets maintained to Grade-A standards retain marquee tenants and command tighter cap rates at exit.",
  },
];
