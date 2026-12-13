import type { Metadata } from "next";
import {
  Instrument_Sans,
  Red_Hat_Text,
  Source_Code_Pro,
} from "next/font/google";
import "./globals.css";
import { SiteChrome } from "@/components/SiteChrome";

const redHatText = Red_Hat_Text({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-red-hat-text",
  display: "swap",
});

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-instrument-sans",
  display: "swap",
});

const sourceCodePro = Source_Code_Pro({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-source-code-pro",
  display: "swap",
});

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://flexewealth.com"
).replace(/\/+$/, "");

const SITE_TITLE =
  "Flexewealth — Real Estate Portfolio Management | Gurugram & Delhi NCR";
const SITE_DESCRIPTION =
  "Flexewealth advises Family Offices, HNIs, Private Investors, and Corporates on strategic real estate investments, yield monetization, and end-to-end asset stewardship in Gurugram and Delhi NCR.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  alternates: {
    canonical: "./",
  },
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    siteName: "Flexewealth",
    type: "website",
    images: [
      {
        url: "/images/commercial-office.jpg",
        width: 1200,
        height: 800,
        alt: "Flexewealth Real Estate Portfolio Management — Gurugram & Delhi NCR",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ["/images/commercial-office.jpg"],
  },
};

const JSON_LD = {
  "@context": "https://schema.org",
  "@type": ["FinancialService", "Organization"],
  name: "Flexewealth",
  alternateName: "Flexewealth Real Estate Portfolio Management",
  url: SITE_URL,
  logo: `${SITE_URL}/icon.svg`,
  image: `${SITE_URL}/images/commercial-office.jpg`,
  description: SITE_DESCRIPTION,
  telephone: "+91-98995-57876",
  founder: {
    "@type": "Person",
    name: "Suraj Sharma",
    jobTitle: "Founder & Principal Portfolio Manager",
  },
  parentOrganization: {
    "@type": "Organization",
    name: "Gangaur Realtech and Relocations Pvt Ltd",
  },
  areaServed: [
    { "@type": "City", name: "Gurugram" },
    { "@type": "AdministrativeArea", name: "Delhi NCR" },
  ],
  address: {
    "@type": "PostalAddress",
    streetAddress:
      "1st Floor, Plot No 44, Sector 44, near HUDA City Centre",
    addressLocality: "Gurugram",
    addressRegion: "Haryana",
    postalCode: "122003",
    addressCountry: "IN",
  },
  sameAs: [
    "https://www.linkedin.com/company/flexettle",
    "https://www.facebook.com/flexettle",
    "https://www.instagram.com/flexettle",
    "https://www.twitter.com/flexettle",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`scroll-smooth ${redHatText.variable} ${instrumentSans.variable} ${sourceCodePro.variable}`}
    >
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
          rel="stylesheet"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
        />
      </head>
      <body className="bg-light-surface text-light-on-surface font-body antialiased min-h-screen flex flex-col selection:bg-light-primary-container selection:text-light-on-primary-container">
        <SiteChrome>{children}</SiteChrome>
      </body>
    </html>
  );
}
