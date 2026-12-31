import { useState, type ImgHTMLAttributes } from "react";
import { useBranding } from "./useBranding";

type BrandLogoProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "alt">;

/** Logo tenant; kalau gagal dimuat, beralih ke logo bawaan bundle (tidak ada ikon gambar rusak). */
export const BrandLogo = (props: BrandLogoProps) => {
  const { logoUrl, fallbackLogoUrl, name } = useBranding();
  const [failed, setFailed] = useState(false);

  return (
    <img
      {...props}
      src={failed ? fallbackLogoUrl : logoUrl}
      alt={name}
      onError={() => setFailed(true)}
    />
  );
};
