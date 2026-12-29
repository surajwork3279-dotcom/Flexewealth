"use client";

import { usePathname } from "next/navigation";
import type { NavigationSettings, SiteGlobalSettings } from "@/lib/cms/types";
import { EcosystemBar } from "./EcosystemBar";
import { FloatingContactWidget } from "./FloatingContactWidget";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { InquiryModalProvider } from "./InquiryModalProvider";

interface SiteChromeProps {
  children: React.ReactNode;
  siteGlobal: SiteGlobalSettings;
  navigation: NavigationSettings;
}

export function SiteChrome({
  children,
  siteGlobal,
  navigation,
}: SiteChromeProps) {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith("/admin");

  if (isAdminRoute) {
    return <>{children}</>;
  }

  return (
    <InquiryModalProvider>
      <div className="min-h-screen flex flex-col">
        <EcosystemBar navigation={navigation} />
        <Header siteGlobal={siteGlobal} navigation={navigation} />
        <div className="flex-1 flex flex-col">{children}</div>
        <Footer siteGlobal={siteGlobal} navigation={navigation} />
        <FloatingContactWidget />
      </div>
    </InquiryModalProvider>
  );
}
