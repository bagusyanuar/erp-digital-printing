import type { OrderRepository, OrderParams, ProcessPaymentInput, RepayPaymentInput, RefundOrderInput, CancelOrderInput, OrderReportWidgetsParams, OrderReportWidgetsModel, SalesReportWidgetsParams, SalesReportWidgetsModel, SalesTrendParams, SalesTrendItem, CategorySalesParams, CategorySalesItem, PaymentSalesParams, PaymentSalesItem, ProductSalesParams } from "../../domains/repositories/order.repository";
import type { SaveDraftOrderInput, DataRepairOrderInput } from "../inputs/order.input";
import type { OrderModel, OrderSpkModel, OrderPaymentModel, ProductSalesItemModel } from "../../domains/models/order.model";
import type { PaginatedResponse } from "@core/shared/api/pagination";


export class SaveDraftOrder {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(input: SaveDraftOrderInput): Promise<void> {
    await this.orderRepository.saveDraft(input);
  }
}

export class GetOrders {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(params: OrderParams): Promise<PaginatedResponse<OrderModel>> {
    return await this.orderRepository.getOrders(params);
  }
}

export class SubmitOrder {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(id: string): Promise<void> {
    await this.orderRepository.submitOrder(id);
  }
}

export class PayOrder {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(id: string, input: ProcessPaymentInput): Promise<void> {
    await this.orderRepository.payOrder(id, input);
  }
}

export class RepayOrder {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(id: string, input: RepayPaymentInput): Promise<void> {
    await this.orderRepository.repayOrder(id, input);
  }
}

export class GetOrderSpk {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(id: string): Promise<OrderSpkModel> {
    return await this.orderRepository.getOrderSpk(id);
  }
}

export class GetOrderPayments {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(id: string): Promise<OrderPaymentModel[]> {
    return await this.orderRepository.getOrderPayments(id);
  }
}

export class UpdateOrderStatus {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(id: string, status: string): Promise<void> {
    await this.orderRepository.updateOrderStatus(id, status);
  }
}

export class GetOrderById {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(id: string): Promise<OrderModel> {
    return await this.orderRepository.getOrderById(id);
  }
}

export class UpdateOrder {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(id: string, input: SaveDraftOrderInput): Promise<void> {
    await this.orderRepository.updateOrder(id, input);
  }
}

export class GetOrderReportWidgets {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(params: OrderReportWidgetsParams): Promise<OrderReportWidgetsModel> {
    return await this.orderRepository.getOrderReportWidgets(params);
  }
}

export class GetSalesReportWidgets {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(params: SalesReportWidgetsParams): Promise<SalesReportWidgetsModel> {
    return await this.orderRepository.getSalesReportWidgets(params);
  }
}

export class GetSalesTrend {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(params: SalesTrendParams): Promise<SalesTrendItem[]> {
    return await this.orderRepository.getSalesTrend(params);
  }
}

export class RefundOrder {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(id: string, input: RefundOrderInput): Promise<void> {
    await this.orderRepository.refundOrder(id, input);
  }
}

export class GetCategorySales {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(params: CategorySalesParams): Promise<CategorySalesItem[]> {
    return await this.orderRepository.getCategorySales(params);
  }
}

export class GetProductSales {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(params?: ProductSalesParams): Promise<PaginatedResponse<ProductSalesItemModel>> {
    return await this.orderRepository.getProductSales(params);
  }
}

export class GetPaymentSales {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(params: PaymentSalesParams): Promise<PaymentSalesItem[]> {
    return await this.orderRepository.getPaymentSales(params);
  }
}

export class CancelOrder {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(id: string, input: CancelOrderInput): Promise<void> {
    await this.orderRepository.cancelOrder(id, input);
  }
}

export class MergeOrder {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(targetOrderId: string, sourceOrderId: string): Promise<OrderModel> {
    return await this.orderRepository.mergeOrder(targetOrderId, sourceOrderId);
  }
}

export class CreateDirectOrder {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(input: SaveDraftOrderInput): Promise<OrderModel> {
    return await this.orderRepository.createDirectOrder(input);
  }
}

/** Sementara: buat + bayar order backdate (role data-repair). */
export class CreateDataRepairOrder {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(input: DataRepairOrderInput): Promise<OrderModel> {
    return await this.orderRepository.createDataRepairOrder(input);
  }
}

export class UpdatePaymentMethod {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(orderId: string, paymentId: string, paymentMethod: string): Promise<OrderModel> {
    return await this.orderRepository.updatePaymentMethod(orderId, paymentId, paymentMethod);
  }
}




