import { useContext } from "react";
import { BrandingContext } from "./BrandingContext";
import type { Branding } from "./branding";

export const useBranding = (): Branding => {
  const branding = useContext(BrandingContext);
  if (!branding) {
    throw new Error("useBranding harus dipakai di dalam <BrandingProvider>");
  }
  return branding;
};
