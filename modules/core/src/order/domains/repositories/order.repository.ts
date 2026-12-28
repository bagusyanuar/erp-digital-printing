import type { DraftOrderModel, OrderModel, OrderSpkModel, OrderPaymentModel, ProductSalesItemModel } from "../models/order.model";
import type { PaginatedResponse } from "@core/shared/api/pagination";

export interface OrderParams {
  page: number;
  limit: number;
  status?: string;
  designer_id?: string;
  cashier_id?: string;
  payment_status?: string;
  search?: string;
  start_date?: string;
  end_date?: string;
  customer_type?: string;
  payment_methods?: string;
  date_by?: "created" | "invoice";
  category_id?: string;
  is_invoiced?: boolean;
}

export interface PaymentItemInput {
  payment_method: string;
  amount_paid: number;
}

export interface PaymentProcessItemPriceInput {
  id: string;
  price_per_unit: number;
}

export interface ProcessPaymentInput {
  reseller_id: string | null;
  customer_name: string;
  customer_phone: string;
  payments: PaymentItemInput[];
  items?: PaymentProcessItemPriceInput[];
  /** Sementara (data-repair): waktu bayar asli, "YYYY-MM-DDTHH:mm" WIB. */
  transaction_date?: string;
}

export interface RepayPaymentInput {
  payments: PaymentItemInput[];
  /** Sementara (data-repair): waktu pelunasan asli, "YYYY-MM-DDTHH:mm" WIB. */
  transaction_date?: string;
}

export interface RefundOrderInput {
  payment_method: string;
  amount: number;
  reason: string;
}

export interface CancelOrderInput {
  reason: string;
}

export interface OrderReportWidgetsParams {
  status?: string;
  payment_status?: string;
  designer_id?: string;
  cashier_id?: string;
  search?: string;
  start_date?: string;
  end_date?: string;
  customer_type?: string;
  payment_method?: string;
  date_by?: "created" | "invoice";
}

export interface OrderReportWidgetsModel {
  omset_penjualan: number;
  total_piutang: number;
  belum_lunas_count: number;
  volume_transaksi?: number;
  total_produk_terjual?: number;
  status_nota?: {
    lunas: number;
    belum_lunas: number;
  };
}

export interface SalesReportWidgetsParams {
  status?: string;
  payment_status?: string;
  designer_id?: string;
  cashier_id?: string;
  search?: string;
  start_date?: string;
  end_date?: string;
  customer_type?: string;
  payment_method?: string;
  date_by?: "created" | "invoice";
  category_id?: string;
}

export interface SalesReportWidgetsModel {
  omset_penjualan: number;
  volume_transaksi: number;
  total_produk_terjual: number;
  total_item_sku?: number;
  lunas_count: number;
  belum_lunas_count: number;
}

export interface SalesTrendParams {
  type?: "weekly" | "monthly" | "yearly";
  status?: string;
  payment_status?: string;
  payment_method?: string;
  designer_id?: string;
  cashier_id?: string;
  search?: string;
  start_date?: string;
  end_date?: string;
  customer_type?: string;
  date_by?: "created" | "invoice";
  category_id?: string;
}

export interface SalesTrendItem {
  label: string;
  total: number;
}

export interface CategorySalesParams {
  start_date?: string;
  end_date?: string;
  date_by?: "created" | "invoice";
}

export interface CategorySalesItem {
  category_id: string;
  category_name: string;
  total_sales: number;
}

export interface PaymentSalesParams {
  start_date?: string;
  end_date?: string;
}

export interface PaymentSalesItem {
  payment_method: string;
  total_amount: number;
}

export interface ProductSalesParams {
  page?: number;
  limit?: number;
  status?: string;
  payment_status?: string;
  payment_method?: string;
  designer_id?: string;
  cashier_id?: string;
  search?: string;
  start_date?: string;
  end_date?: string;
  customer_type?: string;
  date_by?: "created" | "invoice";
  category_id?: string;
  sort_by?: string;
  sort_order?: "asc" | "desc";
}

export interface OrderRepository {
  saveDraft(input: DraftOrderModel): Promise<void>;
  getOrders(params: OrderParams): Promise<PaginatedResponse<OrderModel>>;
  submitOrder(id: string): Promise<void>;
  payOrder(id: string, input: ProcessPaymentInput): Promise<void>;
  repayOrder(id: string, input: RepayPaymentInput): Promise<void>;
  refundOrder(id: string, input: RefundOrderInput): Promise<void>;
  cancelOrder(id: string, input: CancelOrderInput): Promise<void>;
  getOrderSpk(id: string): Promise<OrderSpkModel>;
  getOrderPayments(id: string): Promise<OrderPaymentModel[]>;
  updateOrderStatus(id: string, status: string): Promise<void>;
  getOrderById(id: string): Promise<OrderModel>;
  updateOrder(id: string, input: DraftOrderModel): Promise<void>;
  getOrderReportWidgets(params: OrderReportWidgetsParams): Promise<OrderReportWidgetsModel>;
  getSalesReportWidgets(params: SalesReportWidgetsParams): Promise<SalesReportWidgetsModel>;
  getSalesTrend(params: SalesTrendParams): Promise<SalesTrendItem[]>;
  getCategorySales(params: CategorySalesParams): Promise<CategorySalesItem[]>;
  getProductSales(params?: ProductSalesParams): Promise<PaginatedResponse<ProductSalesItemModel>>;
  getPaymentSales(params: PaymentSalesParams): Promise<PaymentSalesItem[]>;
  mergeOrder(targetOrderId: string, sourceOrderId: string): Promise<OrderModel>;
  createDirectOrder(input: DraftOrderModel): Promise<OrderModel>;
  updatePaymentMethod(orderId: string, paymentId: string, paymentMethod: string): Promise<OrderModel>;
}


