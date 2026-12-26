import React from "react";
import type { Lang } from "@/i18n";
import { Header } from "@/components/Header";
import { Footer, type FooterTown } from "@/components/Footer";

interface SiteShellProps {
  lang: Lang;
  towns?: FooterTown[];
  children: React.ReactNode;
}

export const SiteShell: React.FC<SiteShellProps> = ({ lang, towns, children }) => (
  <div className="min-h-screen flex flex-col bg-canvas">
    <Header />
    <main id="main" className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-14 flex flex-col gap-6">
      {children}
    </main>
    <Footer lang={lang} towns={towns} />
  </div>
);
