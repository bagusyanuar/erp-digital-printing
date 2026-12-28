import type { DraftOrderModel, OrderModel, OrderSpkModel, OrderPaymentModel, ProductSalesItemModel } from "@core/order/domains/models/order.model";
import type { OrderRepository, OrderParams, ProcessPaymentInput, RepayPaymentInput, RefundOrderInput, CancelOrderInput, OrderReportWidgetsParams, OrderReportWidgetsModel, SalesReportWidgetsParams, SalesReportWidgetsModel, SalesTrendParams, SalesTrendItem, CategorySalesParams, CategorySalesItem, PaymentSalesParams, PaymentSalesItem, ProductSalesParams } from "@core/order/domains/repositories/order.repository";
import type { PaginatedResponse } from "@core/shared/api/pagination";
import type { DataRepairOrderInput } from "@core/order/applications/inputs/order.input";
import { safeApiCall } from "@infrastructure/libs/error";
import type { HttpClient } from "@erp-digital-printing/http";
import type { DraftOrderRequest } from "../schemas/order.request";
import type { ApiResponse } from "@infrastructure/libs/api-response";
import type { OrderResponse, OrderSpkResponse, OrderPaymentResponse, ProductSalesItemResponse } from "../schemas/order.response";

export function mapOrderResponseToModel(order: OrderResponse): OrderModel {
  return {
    id: order.id,
    job_number: order.job_number,
    invoice_number: order.invoice_number,
    designer_id: order.designer_id,
    designer_name: order.designer_name,
    status: order.status,
    payment_status: order.payment_status,
    customer_name: order.customer_name,
    customer_phone: order.customer_phone,
    reseller_id: order.reseller_id,
    notes: order.notes,
    deadline: order.deadline ?? null,
    cancel_reason: order.cancel_reason ?? null,
    cancelled_at: order.cancelled_at ?? null,
    invoiced_at: order.invoiced_at ?? null,
    total_additional_cost: order.total_additional_cost,
    total_product_price: order.total_product_price,
    grand_total: order.grand_total,
    amount_paid: order.amount_paid,
    remaining_debt: order.remaining_debt ?? 0,
    pending_refund: order.pending_refund ?? 0,
    has_refund: order.has_refund ?? false,
    refund_amount: order.refund_amount ?? 0,
    order_items: (order.order_items ?? []).map((item) => ({
      id: item.id,
      product_variant_id: item.product_variant_id,
      product_name: item.product_name,
      variant_name: item.variant_name,
      category_id: item.category_id,
      category_name: item.category_name,
      category_is_production: item.category_is_production,
      uom: item.uom,
      quantity: item.quantity,
      design_file_url: item.design_file_url,
      production_notes: item.production_notes,
      price_per_unit: item.price_per_unit,
      additional_cost: item.additional_cost,
      subtotal: item.subtotal,
      length_m: item.length_m,
      width_m: item.width_m,
    })),
    order_payments: (order.order_payments ?? []).map((pay) => ({
      id: pay.id,
      cashier_id: pay.cashier_id,
      cashier_name: pay.cashier_name,
      amount: pay.amount,
      payment_method: pay.payment_method,
      payment_type: pay.payment_type,
      payment_number: pay.payment_number,
      created_at: pay.created_at,
    })),
    created_at: order.created_at,
    updated_at: order.updated_at,
  };
}

export class ApiOrderRepository implements OrderRepository {
  constructor(private readonly http: HttpClient) {}

  async saveDraft(input: DraftOrderModel): Promise<void> {
    return safeApiCall(async () => {
      const payload: DraftOrderRequest = {
        designer_id: input.designer_id,
        reseller_id: input.reseller_id,
        customer_name: input.customer_name,
        customer_phone: input.customer_phone,
        notes: input.notes,
        deadline: input.deadline ?? null,
        items: input.items.map((item) => ({
          product_variant_id: item.product_variant_id,
          uom: item.uom,
          quantity: item.quantity,
          design_file_url: item.design_file_url,
          production_notes: item.production_notes,
          finishing_ids: item.finishing_ids,
          length_m: item.length_m,
          width_m: item.width_m,
          price_per_unit: item.price_per_unit,
        })),
      };
      await this.http.post("/orders/draft", payload);
    });
  }

  async getOrders(params: OrderParams): Promise<PaginatedResponse<OrderModel>> {
    return safeApiCall(async () => {
      const query: Record<string, string | number> = {
        page: params.page,
        limit: params.limit,
      };
      if (params.status) {
        query.status = params.status;
      }
      if (params.designer_id) {
        query.designer_id = params.designer_id;
      }
      if (params.cashier_id) {
        query.cashier_id = params.cashier_id;
      }
      if (params.payment_status) {
        query.payment_status = params.payment_status;
      }
      if (params.search) {
        query.search = params.search;
      }
      if (params.start_date) {
        query.start_date = params.start_date;
      }
      if (params.end_date) {
        query.end_date = params.end_date;
      }
      if (params.customer_type) {
        query.customer_type = params.customer_type;
      }
      if (params.payment_methods) {
        query.payment_method = params.payment_methods;
      }
      if (params.date_by) {
        query.date_by = params.date_by;
      }
      if (params.category_id) {
        query.category_id = params.category_id;
      }
      if (params.is_invoiced !== undefined) {
        query.is_invoiced = String(params.is_invoiced);
      }

      const response = await this.http.get<ApiResponse<OrderResponse[]>>(
        "/orders",
        { params: query },
      );

      return {
        data: (response.data ?? []).map(mapOrderResponseToModel),
        page: response.meta?.pagination.current_page ?? 1,
        total: response.meta?.pagination.total_items ?? 0,
        limit: response.meta?.pagination.limit ?? 10,
      };
    });
  }

  async submitOrder(id: string): Promise<void> {
    return safeApiCall(async () => {
      await this.http.put(`/orders/${id}/submit`, {});
    });
  }

  async payOrder(id: string, input: ProcessPaymentInput): Promise<void> {
    return safeApiCall(async () => {
      await this.http.post(`/orders/${id}/pay`, input);
    });
  }

  async repayOrder(id: string, input: RepayPaymentInput): Promise<void> {
    return safeApiCall(async () => {
      await this.http.post(`/orders/${id}/repay`, input);
    });
  }

  async refundOrder(id: string, input: RefundOrderInput): Promise<void> {
    return safeApiCall(async () => {
      await this.http.post(`/orders/${id}/refund`, input);
    });
  }

  async getOrderSpk(id: string): Promise<OrderSpkModel> {
    return safeApiCall(async () => {
      const response = await this.http.get<ApiResponse<OrderSpkResponse>>(
        `/orders/${id}/spk`
      );
      const data = response.data;
      if (!data) {
        throw new Error("Data SPK tidak ditemukan.");
      }
      return {
        order_id: data.order_id,
        job_number: data.job_number,
        invoice_number: data.invoice_number,
        customer_name: data.customer_name,
        customer_phone: data.customer_phone,
        status: data.status,
        notes: data.notes ?? null,
        deadline: data.deadline ?? null,
        spk_by_category: (data.spk_by_category ?? []).map((cat) => ({
          category_id: cat.category_id,
          category_name: cat.category_name,
          items: (cat.items ?? []).map((item) => ({
            id: item.id,
            product_name: item.product_name,
            variant_name: item.variant_name,
            uom: item.uom,
            quantity: item.quantity,
            design_file_url: item.design_file_url,
            production_notes: item.production_notes,
            length_m: item.length_m,
            width_m: item.width_m,
          })),
        })),
      };
    });
  }

  async getOrderPayments(id: string): Promise<OrderPaymentModel[]> {
    return safeApiCall(async () => {
      const response = await this.http.get<ApiResponse<OrderPaymentResponse[]>>(
        `/orders/${id}/payments`
      );
      return (response.data ?? []).map((pay) => ({
        id: pay.id,
        cashier_id: pay.cashier_id,
        cashier_name: pay.cashier_name,
        amount: pay.amount,
        payment_method: pay.payment_method,
        payment_type: pay.payment_type,
        payment_number: pay.payment_number,
        created_at: pay.created_at,
      }));
    });
  }

  async updateOrderStatus(id: string, status: string): Promise<void> {
    return safeApiCall(async () => {
      await this.http.patch(`/orders/${id}/status`, { status });
    });
  }

  async cancelOrder(id: string, input: CancelOrderInput): Promise<void> {
    return safeApiCall(async () => {
      await this.http.post(`/orders/${id}/cancel`, input);
    });
  }

  async getOrderById(id: string): Promise<OrderModel> {
    return safeApiCall(async () => {
      const response = await this.http.get<ApiResponse<OrderResponse>>(`/orders/${id}`);
      const order = response.data;
      if (!order) {
        throw new Error("Order tidak ditemukan.");
      }
      return mapOrderResponseToModel(order);
    });
  }

  async mergeOrder(targetOrderId: string, sourceOrderId: string): Promise<OrderModel> {
    return safeApiCall(async () => {
      const response = await this.http.post<ApiResponse<OrderResponse>>(
        `/orders/${targetOrderId}/merge`,
        { source_order_id: sourceOrderId },
      );
      const order = response.data;
      if (!order) {
        throw new Error("Gagal menggabungkan order.");
      }
      return mapOrderResponseToModel(order);
    });
  }

  async createDirectOrder(input: DraftOrderModel): Promise<OrderModel> {
    return safeApiCall(async () => {
      const payload = {
        designer_id: input.designer_id || undefined,
        reseller_id: input.reseller_id,
        customer_name: input.customer_name,
        customer_phone: input.customer_phone,
        notes: input.notes,
        deadline: input.deadline ?? null,
        items: input.items.map((item) => ({
          product_variant_id: item.product_variant_id,
          uom: item.uom,
          quantity: item.quantity,
          design_file_url: item.design_file_url || undefined,
          production_notes: item.production_notes || undefined,
          finishing_ids: item.finishing_ids,
          length_m: item.length_m,
          width_m: item.width_m,
          price_per_unit: item.price_per_unit,
        })),
      };
      const response = await this.http.post<ApiResponse<OrderResponse>>("/orders/submit", payload);
      const order = response.data;
      if (!order) {
        throw new Error("Gagal membuat pesanan langsung.");
      }
      return mapOrderResponseToModel(order);
    });
  }

  async createDataRepairOrder(input: DataRepairOrderInput): Promise<OrderModel> {
    return safeApiCall(async () => {
      const response = await this.http.post<ApiResponse<OrderResponse>>("/orders/data-repair", input);
      const order = response.data;
      if (!order) {
        throw new Error("Gagal menyimpan transaksi data-repair.");
      }
      return mapOrderResponseToModel(order);
    });
  }

  async updateOrder(id: string, input: DraftOrderModel): Promise<void> {
    return safeApiCall(async () => {
      const payload = {
        designer_id: input.designer_id,
        reseller_id: input.reseller_id,
        customer_name: input.customer_name,
        customer_phone: input.customer_phone,
        notes: input.notes,
        deadline: input.deadline ?? null,
        items: input.items.map((item) => ({
          product_variant_id: item.product_variant_id,
          uom: item.uom,
          quantity: item.quantity,
          design_file_url: item.design_file_url,
          production_notes: item.production_notes,
          finishing_ids: item.finishing_ids,
          length_m: item.length_m,
          width_m: item.width_m,
          price_per_unit: item.price_per_unit,
        })),
      };
      await this.http.put(`/orders/${id}`, payload);
    });
  }

  async getOrderReportWidgets(params: OrderReportWidgetsParams): Promise<OrderReportWidgetsModel> {
    return safeApiCall(async () => {
      const query: Record<string, string | number> = {};
      if (params.status) {
        query.status = params.status;
      }
      if (params.payment_status) {
        query.payment_status = params.payment_status;
      }
      if (params.designer_id) {
        query.designer_id = params.designer_id;
      }
      if (params.cashier_id) {
        query.cashier_id = params.cashier_id;
      }
      if (params.search) {
        query.search = params.search;
      }
      if (params.start_date) {
        query.start_date = params.start_date;
      }
      if (params.end_date) {
        query.end_date = params.end_date;
      }
      if (params.customer_type) {
        query.customer_type = params.customer_type;
      }
      if (params.payment_method) {
        query.payment_method = params.payment_method;
      }
      if (params.date_by) {
        query.date_by = params.date_by;
      }

      const response = await this.http.get<ApiResponse<OrderReportWidgetsModel>>(
        "/orders/reports/widgets",
        { params: query }
      );

      if (!response.data) {
        throw new Error("Gagal memuat data widget laporan.");
      }

      return response.data;
    });
  }

  async getSalesReportWidgets(params: SalesReportWidgetsParams): Promise<SalesReportWidgetsModel> {
    return safeApiCall(async () => {
      const query: Record<string, string | number> = {};
      if (params.status) {
        query.status = params.status;
      }
      if (params.payment_status) {
        query.payment_status = params.payment_status;
      }
      if (params.designer_id) {
        query.designer_id = params.designer_id;
      }
      if (params.cashier_id) {
        query.cashier_id = params.cashier_id;
      }
      if (params.search) {
        query.search = params.search;
      }
      if (params.start_date) {
        query.start_date = params.start_date;
      }
      if (params.end_date) {
        query.end_date = params.end_date;
      }
      if (params.customer_type) {
        query.customer_type = params.customer_type;
      }
      if (params.payment_method) {
        query.payment_method = params.payment_method;
      }
      if (params.date_by) {
        query.date_by = params.date_by;
      }
      if (params.category_id) {
        query.category_id = params.category_id;
      }

      const response = await this.http.get<ApiResponse<SalesReportWidgetsModel>>(
        "/orders/reports/sales-widgets",
        { params: query }
      );

      if (!response.data) {
        throw new Error("Gagal memuat data widget laporan penjualan.");
      }

      return response.data;
    });
  }

  async getSalesTrend(params: SalesTrendParams): Promise<SalesTrendItem[]> {
    return safeApiCall(async () => {
      const query: Record<string, string | number> = {};
      if (params.type) {
        query.type = params.type;
      }
      if (params.status) {
        query.status = params.status;
      }
      if (params.payment_status) {
        query.payment_status = params.payment_status;
      }
      if (params.payment_method) {
        query.payment_method = params.payment_method;
      }
      if (params.designer_id) {
        query.designer_id = params.designer_id;
      }
      if (params.cashier_id) {
        query.cashier_id = params.cashier_id;
      }
      if (params.search) {
        query.search = params.search;
      }
      if (params.start_date) {
        query.start_date = params.start_date;
      }
      if (params.end_date) {
        query.end_date = params.end_date;
      }
      if (params.customer_type) {
        query.customer_type = params.customer_type;
      }
      if (params.date_by) {
        query.date_by = params.date_by;
      }
      if (params.category_id) {
        query.category_id = params.category_id;
      }

      const response = await this.http.get<ApiResponse<SalesTrendItem[]>>(
        "/orders/reports/sales-trend",
        { params: query }
      );

      if (!response.data) {
        throw new Error("Gagal memuat data tren penjualan.");
      }

      return response.data;
    });
  }

  async getCategorySales(params: CategorySalesParams): Promise<CategorySalesItem[]> {
    return safeApiCall(async () => {
      const query: Record<string, string | number> = {};
      if (params.start_date) {
        query.start_date = params.start_date;
      }
      if (params.end_date) {
        query.end_date = params.end_date;
      }
      if (params.date_by) {
        query.date_by = params.date_by;
      }

      const response = await this.http.get<ApiResponse<CategorySalesItem[]>>(
        "/orders/reports/category-sales",
        { params: query }
      );

      if (!response.data) {
        throw new Error("Gagal memuat data kategori cetakan terlaris.");
      }

      return response.data;
    });
  }

  async getProductSales(params?: ProductSalesParams): Promise<PaginatedResponse<ProductSalesItemModel>> {
    return safeApiCall(async () => {
      const query: Record<string, string | number> = {};
      if (params?.page) {
        query.page = params.page;
      }
      if (params?.limit) {
        query.limit = params.limit;
      }
      if (params?.status) {
        query.status = params.status;
      }
      if (params?.payment_status) {
        query.payment_status = params.payment_status;
      }
      if (params?.payment_method) {
        query.payment_method = params.payment_method;
      }
      if (params?.designer_id) {
        query.designer_id = params.designer_id;
      }
      if (params?.cashier_id) {
        query.cashier_id = params.cashier_id;
      }
      if (params?.search) {
        query.search = params.search;
      }
      if (params?.start_date) {
        query.start_date = params.start_date;
      }
      if (params?.end_date) {
        query.end_date = params.end_date;
      }
      if (params?.customer_type) {
        query.customer_type = params.customer_type;
      }
      if (params?.date_by) {
        query.date_by = params.date_by;
      }
      if (params?.category_id) {
        query.category_id = params.category_id;
      }
      if (params?.sort_by) {
        query.sort_by = params.sort_by;
      }
      if (params?.sort_order) {
        query.sort_order = params.sort_order;
      }

      const response = await this.http.get<ApiResponse<ProductSalesItemResponse[]>>(
        "/orders/reports/product-sales",
        { params: query }
      );

      return {
        data: (response.data ?? []).map((item) => ({
          id: item.id,
          product_id: item.product_id,
          product_name: item.product_name,
          variant_name: item.variant_name,
          category_id: item.category_id,
          category_name: item.category_name,
          uom: item.uom,
          total_qty: item.total_qty,
          avg_price: item.avg_price,
          total_revenue: item.total_revenue,
          order_count: item.order_count,
        })),
        page: response.meta?.pagination.current_page ?? 1,
        total: response.meta?.pagination.total_items ?? 0,
        limit: response.meta?.pagination.limit ?? 10,
      };
    });
  }

  async getPaymentSales(params: PaymentSalesParams): Promise<PaymentSalesItem[]> {
    return safeApiCall(async () => {
      const query: Record<string, string | number> = {};
      if (params.start_date) {
        query.start_date = params.start_date;
      }
      if (params.end_date) {
        query.end_date = params.end_date;
      }

      const response = await this.http.get<ApiResponse<PaymentSalesItem[]>>(
        "/orders/reports/payment-sales",
        { params: query }
      );

      if (!response.data) {
        throw new Error("Gagal memuat data penjualan metode pembayaran.");
      }

      return response.data;
    });
  }

  async updatePaymentMethod(orderId: string, paymentId: string, paymentMethod: string): Promise<OrderModel> {
    return safeApiCall(async () => {
      const response = await this.http.patch<ApiResponse<OrderResponse>>(
        `/orders/${orderId}/payments/${paymentId}`,
        { payment_method: paymentMethod }
      );

      const order = response.data;
      if (!order) {
        throw new Error("Gagal mengubah metode pembayaran.");
      }

      return mapOrderResponseToModel(order);
    });
  }
}
