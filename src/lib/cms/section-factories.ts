import type {
  PageSection,
  PageSectionType,
} from "@/lib/cms/types";

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export const SECTION_TEMPLATE_META: Array<{
  type: PageSectionType;
  label: string;
  icon: string;
  description: string;
}> = [
  {
    type: "banner",
    label: "Banner (Hero)",
    icon: "view_carousel",
    description:
      "Full-width institutional hero banner with eyebrow pill, heading, CTA buttons, and optional visual.",
  },
  {
    type: "text_image",
    label: "Text & Image",
    icon: "splitscreen_left",
    description:
      "Two-column editorial narrative paired with an image, ALT text, caption, and optional CTA.",
  },
  {
    type: "services_grid",
    label: "Services Grid",
    icon: "grid_view",
    description:
      "Structured 2- or 3-column grid of capability cards with icons, badges, bullet points, and links.",
  },
  {
    type: "location_block",
    label: "Location / Asset Block",
    icon: "location_city",
    description:
      "Showcase key Gurugram & Delhi NCR hubs, micro-markets, or portfolio offices with badges & highlights.",
  },
  {
    type: "testimonials",
    label: "Testimonials Carousel",
    icon: "format_quote",
    description:
      "Client & family-office testimonials with manual left/right controls (Global or Custom items).",
  },
  {
    type: "faq",
    label: "FAQ Accordion",
    icon: "quiz",
    description:
      "Expandable governance & advisory Q&A block with optional automatic FAQPage JSON-LD schema.",
  },
  {
    type: "cta",
    label: "Call to Action (CTA)",
    icon: "campaign",
    description:
      "High-clarity conversion band with buttons, optional Cal.com booking embed, or WhatsApp trigger.",
  },
  {
    type: "rich_text",
    label: "Rich Text / Editorial",
    icon: "article",
    description:
      "Clean WYSIWYG editorial canvas supporting H2/H3, lists, blockquotes, tables, and inline images.",
  },
];

export function createSectionTemplate(type: PageSectionType): PageSection {
  switch (type) {
    case "banner":
      return {
        id: makeId("sec-banner"),
        type: "banner",
        visible: true,
        surface: "white",
        eyebrow: "FLEXEWEALTH ADVISORY · GURUGRAM & DELHI NCR",
        headingLevel: "h1",
        heading: "Institutional Stewardship for Private Real Estate.",
        subheading:
          "Independent underwriting, active yield monetization, and end-to-end asset management for Family Offices, HNIs, and Corporates.",
        primaryCtaLabel: "Schedule a 1-on-1 Video Consultation",
        primaryCtaHref: "/#book-call",
        secondaryCtaLabel: "Explore Our Services",
        secondaryCtaHref: "/#services",
        imageUrl: "",
        imageAlt: "",
        imageCaption: "",
        alignment: "left",
      };
    case "text_image":
      return {
        id: makeId("sec-textimg"),
        type: "text_image",
        visible: true,
        surface: "slate",
        eyebrow: "STRATEGIC PERSPECTIVE",
        heading: "Disciplined Entry Meets Ongoing Asset Care.",
        bodyHtml:
          "<p>Every acquisition and leasing decision is anchored in micro-market benchmarks, title hygiene, and measurable exit liquidity.</p><ul><li>Zero developer inventory bias</li><li>Principal-led due diligence</li><li>Quarterly technical &amp; financial oversight</li></ul>",
        ctaLabel: "Discuss Your Mandate",
        ctaHref: "/#book-call",
        imageUrl: "/images/commercial-office.jpg",
        imageAlt: "Grade-A commercial office architecture in Gurugram",
        imageCaption: "Gurugram Grade-A Commercial Corridor",
        mediaPosition: "right",
      };
    case "services_grid":
      return {
        id: makeId("sec-grid"),
        type: "services_grid",
        visible: true,
        surface: "white",
        eyebrow: "CAPABILITIES",
        heading: "Structured Advisory Services.",
        intro:
          "Comprehensive execution tailored to private capital and corporate real estate portfolios.",
        columns: 3,
        cards: [
          {
            id: makeId("card"),
            icon: "gavel",
            badge: "PILLAR 01",
            title: "Strategic Acquisitions",
            description:
              "Underwritten commercial and plotted opportunities locked in at a disciplined basis.",
            bullets: ["Title & RERA verification", "Cap-rate stress testing"],
            imageUrl: "",
            imageAlt: "",
            ctaLabel: "Explore service",
            ctaHref: "/services/real-estate-investments",
          },
          {
            id: makeId("card"),
            icon: "assured_workload",
            badge: "PILLAR 02",
            title: "Yield Monetization",
            description:
              "Converting bare-shell or idle holdings into corporate-leased cash-flow engines.",
            bullets: ["Blue-chip tenant placement", "Leased-to-Divest structuring"],
            imageUrl: "",
            imageAlt: "",
            ctaLabel: "Explore service",
            ctaHref: "/services/property-monetization",
          },
          {
            id: makeId("card"),
            icon: "engineering",
            badge: "PILLAR 03",
            title: "Asset Stewardship",
            description:
              "Preventive maintenance, vendor SLAs, and conflict-free tenant representation.",
            bullets: ["Quarterly MEP inspections", "Lease renewal management"],
            imageUrl: "",
            imageAlt: "",
            ctaLabel: "Explore service",
            ctaHref: "/services/property-management",
          },
        ],
      };
    case "location_block":
      return {
        id: makeId("sec-loc"),
        type: "location_block",
        visible: true,
        surface: "slate",
        eyebrow: "KEY CORRIDORS & HUBS",
        heading: "On-Ground Micro-Market Coverage.",
        intro:
          "Deep underwriting intelligence across Gurugram's most resilient institutional and residential belts.",
        locations: [
          {
            id: makeId("loc"),
            name: "Golf Course Road & Cyber City",
            tagline: "Grade-A Commercial & Pre-Leased Core",
            address: "Sector 24–54 Belt, Gurugram, Haryana",
            highlights: [
              "High MNC & GCC occupier concentration",
              "Strong institutional lease covenants",
              "Deep liquidity for pre-leased floors",
            ],
            badges: ["Grade-A Offices", "Pre-Leased Yield"],
            imageUrl: "/images/commercial-office.jpg",
            imageAlt: "Commercial towers on Golf Course Road, Gurugram",
            imageCaption: "",
            mapLink: "",
            ctaLabel: "Discuss Corridor Opportunities",
            ctaHref: "/#book-call",
          },
        ],
      };
    case "testimonials":
      return {
        id: makeId("sec-test"),
        type: "testimonials",
        visible: true,
        surface: "white",
        eyebrow: "CLIENT PERSPECTIVES",
        heading: "Trusted by Family Offices, HNIs & Corporates.",
        intro:
          "Confidential mandates measured by long-term yield and execution clarity.",
        source: "global",
        items: [],
      };
    case "faq":
      return {
        id: makeId("sec-faq"),
        type: "faq",
        visible: true,
        surface: "slate",
        eyebrow: "CLARITY & GOVERNANCE",
        heading: "Frequently Asked Questions",
        intro: "",
        source: "custom",
        emitFaqSchema: true,
        items: [
          {
            id: makeId("faq"),
            question: "How do we initiate a confidential portfolio review?",
            answer:
              "Schedule a private 30-minute video call directly with our Principal to outline your current holdings, yield targets, and investment horizon.",
            defaultOpen: true,
          },
        ],
      };
    case "cta":
      return {
        id: makeId("sec-cta"),
        type: "cta",
        visible: true,
        surface: "white",
        eyebrow: "PRIVATE CONSULTATION",
        heading: "Ready to Structure Your Real Estate Mandate?",
        copy: "Speak directly with Suraj Sharma for transparent underwriting, monetization strategy, or hands-free asset stewardship.",
        primaryCtaLabel: "Book a 1-on-1 Video Call",
        primaryCtaHref: "/#book-call",
        secondaryCtaLabel: "Explore All Services",
        secondaryCtaHref: "/#services",
        showCalEmbed: false,
        showWhatsAppAction: true,
      };
    case "rich_text":
      return {
        id: makeId("sec-rich"),
        type: "rich_text",
        visible: true,
        surface: "white",
        eyebrow: "INSTITUTIONAL BRIEF",
        heading: "Editorial Overview",
        bodyHtml:
          "<p>Add structured headings, bulleted takeaways, blockquotes, comparison tables, or inline imagery using the rich text toolbar.</p>",
      };
  }
}
