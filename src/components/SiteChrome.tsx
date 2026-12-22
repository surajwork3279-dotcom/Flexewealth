"use client";

import { usePathname } from "next/navigation";
import { EcosystemBar } from "./EcosystemBar";
import { FloatingContactWidget } from "./FloatingContactWidget";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { InquiryModalProvider } from "./InquiryModalProvider";

export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith("/admin");

  if (isAdminRoute) {
    return <>{children}</>;
  }

  return (
    <InquiryModalProvider>
      <div className="min-h-screen flex flex-col">
        <EcosystemBar />
        <Header />
        <div className="flex-1 flex flex-col">{children}</div>
        <Footer />
        <FloatingContactWidget />
      </div>
    </InquiryModalProvider>
  );
}
