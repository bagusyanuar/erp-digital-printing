import type { DraftOrderItemModel } from "../../domains/models/order.model";

/**
 * Sementara: input ulang transaksi saat server mati (role data-repair).
 * transaction_date = waktu transaksi asli, WIB, format "YYYY-MM-DDTHH:mm".
 */
export interface DataRepairOrderInput {
  transaction_date: string;
  reseller_id: string | null;
  customer_name: string;
  customer_phone: string;
  notes: string;
  items: DraftOrderItemModel[];
  payments: { payment_method: string; amount_paid: number }[];
}

export interface SaveDraftOrderInput {
  designer_id: string;
  reseller_id: string | null;
  customer_name: string;
  customer_phone: string;
  notes: string;
  deadline?: string | null;
  items: DraftOrderItemModel[];
}
