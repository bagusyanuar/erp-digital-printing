import type { ReactNode } from "react";
import { useBranding } from "./useBranding";

interface ReceiptHeaderProps {
  /** Kelas untuk baris di bawah judul (warna beda antara preview layar dan gambar nota). */
  lineClassName: string;
  /** Disisipkan tepat di bawah judul, mis. badge "NOTA SEMENTARA". */
  afterTitle?: ReactNode;
}

/**
 * Header nota versi JSX (preview + gambar nota WA). Isinya sama dengan `buildReceiptHeaderRaw`
 * yang benar-benar tercetak di printer thermal.
 */
export const ReceiptHeader = ({ lineClassName, afterTitle }: ReceiptHeaderProps) => {
  const { receiptName, receiptLines } = useBranding();
  return (
    <>
      <span className="font-bold text-sm block">{receiptName}</span>
      {afterTitle}
      {receiptLines.map((line, i) => (
        <span key={i} className={`block text-[10px] ${lineClassName}`}>
          {line}
        </span>
      ))}
    </>
  );
};
