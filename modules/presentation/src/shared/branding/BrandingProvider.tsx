import { useEffect, useState, type ReactNode } from "react";
import { BrandingContext } from "./BrandingContext";
import {
  BRANDING_JSON_URL,
  BRANDING_LOGO_URL,
  brandingFromDefaults,
  parseBranding,
  type Branding,
  type BrandingDefaults,
} from "./branding";

/** Batas tunggu branding sebelum app tetap dirender dengan default. */
const LOAD_TIMEOUT_MS = 3000;

const fetchBrandingJson = async (signal: AbortSignal): Promise<unknown> => {
  const res = await fetch(BRANDING_JSON_URL, { signal, cache: "no-cache" });
  // Sebelum nginx dikonfigurasi, path ini bisa jatuh ke SPA dan mengembalikan index.html (200).
  const contentType = res.headers.get("content-type") ?? "";
  if (!res.ok || !contentType.includes("json")) {
    throw new Error(`branding.json tidak tersedia (${res.status} ${contentType})`);
  }
  return res.json();
};

/** True kalau logo tenant benar-benar gambar yang bisa ditampilkan. */
const probeImage = (url: string): Promise<boolean> =>
  new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img.naturalWidth > 0);
    img.onerror = () => resolve(false);
    img.src = url;
  });

const applyDocumentBranding = (branding: Branding) => {
  document.title = branding.name;

  let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.head.appendChild(link);
  }
  link.removeAttribute("type"); // favicon bawaan bertipe svg, logo tenant png
  link.href = branding.logoUrl;
};

interface BrandingProviderProps {
  defaults: BrandingDefaults;
  children: ReactNode;
}

/**
 * Memuat branding tenant sekali saat app start. Children baru dirender setelah branding
 * siap (atau gagal / lewat batas waktu), supaya tidak ada kedipan brand default sebelum
 * brand tenant muncul. Kalau apa pun gagal, app tetap jalan dengan default bundle.
 */
export const BrandingProvider = ({ defaults, children }: BrandingProviderProps) => {
  const [branding, setBranding] = useState<Branding | null>(null);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), LOAD_TIMEOUT_MS);

    const load = async () => {
      const [jsonResult, logoOk] = await Promise.all([
        fetchBrandingJson(controller.signal).then(
          (data) => ({ ok: true as const, data }),
          (error: unknown) => ({ ok: false as const, error }),
        ),
        Promise.race([
          probeImage(BRANDING_LOGO_URL),
          new Promise<boolean>((resolve) => window.setTimeout(() => resolve(false), LOAD_TIMEOUT_MS)),
        ]),
      ]);

      let next: Branding;
      if (jsonResult.ok) {
        next = parseBranding(jsonResult.data, defaults);
      } else {
        console.warn("[branding] memakai default:", jsonResult.error);
        next = brandingFromDefaults(defaults);
      }
      next = { ...next, logoUrl: logoOk ? BRANDING_LOGO_URL : defaults.fallbackLogoUrl };

      if (!cancelled) {
        applyDocumentBranding(next);
        setBranding(next);
      }
    };

    void load().finally(() => window.clearTimeout(timer));

    return () => {
      cancelled = true;
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [defaults]);

  if (!branding) return null;

  return <BrandingContext.Provider value={branding}>{children}</BrandingContext.Provider>;
};
