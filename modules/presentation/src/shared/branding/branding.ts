/**
 * Branding per tenant.
 *
 * Satu build FE dipakai semua tenant, jadi nama & logo diambil saat runtime dari
 * `/branding/*` di domain yang sedang dibuka. Di server, shared-nginx melayani path ini
 * dari folder tenant masing-masing (fallback ke `_default`). Di local dev, plugin Vite
 * meniru perilaku yang sama dari `apps/back-office-app/.dev-branding/`.
 */

export const BRANDING_JSON_URL = "/branding/branding.json";
export const BRANDING_LOGO_URL = "/branding/logo.png";

export interface Branding {
  /** Nama singkat brand, mis. di sidebar dan title tab. */
  name: string;
  /** Teks kecil di bawah nama di sidebar. */
  tagline: string;
  /** Judul header nota (sementara, sebelum receipt_settings dari BE). */
  receiptName: string;
  /** URL logo tenant. */
  logoUrl: string;
  /** Logo bawaan bundle, dipakai kalau logo tenant gagal dimuat. */
  fallbackLogoUrl: string;
}

export type BrandingDefaults = Omit<Branding, "logoUrl">;

const pickString = (value: unknown, fallback: string): string =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : fallback;

/** Gabungkan isi branding.json dengan default; field yang kosong/salah tipe memakai default. */
export const parseBranding = (raw: unknown, defaults: BrandingDefaults): Branding => {
  const data = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    name: pickString(data.name, defaults.name),
    tagline: pickString(data.tagline, defaults.tagline),
    receiptName: pickString(data.receiptName, defaults.receiptName),
    logoUrl: BRANDING_LOGO_URL,
    fallbackLogoUrl: defaults.fallbackLogoUrl,
  };
};

/** Branding tanpa file tenant sama sekali: semua dari default bundle. */
export const brandingFromDefaults = (defaults: BrandingDefaults): Branding => ({
  ...defaults,
  logoUrl: defaults.fallbackLogoUrl,
});
