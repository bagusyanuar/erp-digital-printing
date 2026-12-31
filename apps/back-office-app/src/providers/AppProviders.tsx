import type { ReactNode } from "react";
import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DIProvider } from "@presentation/shared/di/DIProvider";
import type { AppContainer } from "@presentation/shared/di/DIContext";
import { BrandingProvider } from "@presentation/shared/branding/BrandingProvider";
import type { BrandingDefaults } from "@presentation/shared/branding/branding";
import brandLogo from "../assets/brand-logo.png";

const queryClient = new QueryClient();

// Dipakai kalau /branding/* tenant tidak tersedia. Nilai = tampilan tenant `made` sebelum fitur branding.
const brandingDefaults: BrandingDefaults = {
  name: "MADE",
  tagline: "Digital Printing ERP",
  receiptName: "MADE DIGITAL PRINTING",
  receiptLines: [
    "INDOOR - OUTDOOR - A3+ - DTF - SPANDUK KAIN",
    "Jl. Kali Sindang, Jagalan, Jebres - Solo",
    "Buka : 08.00 (Pagi) - 01.00 (Malam)",
    "WA. 082134305050",
  ],
  fallbackLogoUrl: brandLogo,
};

interface AppProvidersProps {
  children: ReactNode;
  container: AppContainer;
}

/**
 * AppProviders
 *
 * Wrapper terpusat untuk seluruh Provider aplikasi.
 * Cukup satu DIProvider — tidak perlu nesting per modul.
 */
export const AppProviders: React.FC<AppProvidersProps> = ({
  children,
  container,
}) => {
  return (
    <QueryClientProvider client={queryClient}>
      <DIProvider container={container}>
        <BrandingProvider defaults={brandingDefaults}>{children}</BrandingProvider>
      </DIProvider>
    </QueryClientProvider>
  );
};
