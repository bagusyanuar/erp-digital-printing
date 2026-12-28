export interface DraftOrderItemModel {
  product_variant_id: string;
  uom: string;
  quantity: number;
  design_file_url: string;
  production_notes: string;
  finishing_ids: string[];
  length_m?: number;
  width_m?: number;
  price_per_unit?: number;
}

export interface DraftOrderModel {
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

export interface OrderItemModel {
  id: string;
  product_variant_id: string;
  product_name: string;
  variant_name: string;
  category_id?: string;
  category_name?: string;
  category_is_production?: boolean;
  uom: string;
  quantity: number;
  design_file_url: string;
  production_notes: string;
  price_per_unit: number;
  additional_cost: number;
  subtotal: number;
  length_m?: number;
  width_m?: number;
}

export interface OrderModel {
  id: string;
  job_number: string;
  invoice_number: string | null;
  designer_id: string;
  designer_name: string;
  status: string;
  payment_status: string;
  customer_name: string | null;
  customer_phone: string | null;
  reseller_id: string | null;
  notes: string;
  deadline?: string | null;
  cancel_reason?: string | null;
  cancelled_at?: string | null;
  invoiced_at?: string | null;
  total_additional_cost: number;
  total_product_price: number;
  grand_total: number;
  amount_paid: number;
  remaining_debt?: number;
  pending_refund?: number;
  has_refund?: boolean;
  refund_amount?: number;
  order_items: OrderItemModel[];
  order_payments?: OrderPaymentModel[];
  created_at: string;
  updated_at: string;
}

export interface SpkItemModel {
  id: string;
  product_name: string;
  variant_name: string;
  uom: string;
  quantity: number;
  design_file_url: string;
  production_notes: string;
  length_m?: number | null;
  width_m?: number | null;
}

export interface SpkCategoryModel {
  category_id: string;
  category_name: string;
  items: SpkItemModel[];
}

export interface OrderSpkModel {
  order_id: string;
  job_number: string;
  invoice_number: string;
  customer_name: string;
  customer_phone: string;
  status: string;
  notes?: string | null;
  deadline?: string | null;
  spk_by_category: SpkCategoryModel[];
}

export interface OrderPaymentModel {
  id: string;
  cashier_id: string;
  cashier_name: string;
  amount: number;
  payment_method: string;
  payment_type: string;
  payment_number: number;
  created_at: string;
}

export interface ProductSalesItemModel {
  id: string;
  product_id: string;
  product_name: string;
  variant_name: string;
  category_id: string;
  category_name: string;
  uom: string;
  total_qty: number;
  avg_price: number;
  total_revenue: number;
  order_count: number;
}


