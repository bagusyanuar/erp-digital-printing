import type { DraftOrderItemModel } from "../../domains/models/order.model";

export interface SaveDraftOrderInput {
  designer_id: string;
  reseller_id: string | null;
  customer_name: string;
  customer_phone: string;
  notes: string;
  deadline?: string | null;
  items: DraftOrderItemModel[];
  /** Sementara (data-repair): waktu tiket asli, "YYYY-MM-DDTHH:mm" WIB. */
  transaction_date?: string;
}
