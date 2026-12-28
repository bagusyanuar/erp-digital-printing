// Sementara: data-repair, input ulang transaksi yang tercatat di luar aplikasi
// saat server mati (14-17 Des 2026). Hapus file ini dan pemakaiannya setelah
// semua data selesai diinput.

export const DATA_REPAIR_ROLE = "data-repair";
export const REPAIR_JOB_PREFIX = "JOB-R/";
export const REPAIR_INV_PREFIX = "INV-R/";

// Tanggal tiket wajib di periode server mati; tanggal bayar boleh sampai hari ini.
export const DATA_REPAIR_TICKET_MIN = new Date(2026, 11, 14, 0, 0);
export const DATA_REPAIR_TICKET_MAX = new Date(2026, 11, 17, 23, 59);

export const isRepairJobNumber = (jobNumber?: string | null): boolean =>
  !!jobNumber && jobNumber.startsWith(REPAIR_JOB_PREFIX);

export const isRepairInvoiceNumber = (invoiceNumber?: string | null): boolean =>
  !!invoiceNumber && invoiceNumber.startsWith(REPAIR_INV_PREFIX);

/** "YYYY-MM-DDTHH:mm" waktu lokal (WIB), format transaction_date backend. */
export const toLocalDateTimeString = (d: Date): string => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
