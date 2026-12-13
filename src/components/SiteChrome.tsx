"use client";

import { usePathname } from "next/navigation";
import { EcosystemBar } from "./EcosystemBar";
import { FloatingWhatsAppButton } from "./FloatingWhatsAppButton";
import { Header } from "./Header";
import { Footer } from "./Footer";

export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith("/admin");

  if (isAdminRoute) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <EcosystemBar />
      <Header />
      <div className="flex-1 flex flex-col">{children}</div>
      <Footer />
      <FloatingWhatsAppButton />
    </div>
  );
}
