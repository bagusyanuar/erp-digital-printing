import { ApiOrderRepository } from "../repositories/order.repository";
import { SaveDraftOrder, GetOrders, SubmitOrder, PayOrder, RepayOrder, RefundOrder, CancelOrder, GetOrderSpk, GetOrderPayments, UpdateOrderStatus, GetOrderById, UpdateOrder, GetOrderReportWidgets, GetSalesReportWidgets, GetSalesTrend, GetCategorySales, GetPaymentSales, GetProductSales, MergeOrder, CreateDirectOrder, CreateDataRepairOrder, UpdatePaymentMethod } from "@core/order/applications/usecases/order.usecase";
import type { HttpClient } from "@erp-digital-printing/http";


export function saveDraftUseCase(http: HttpClient): SaveDraftOrder {
  const repository = new ApiOrderRepository(http);
  return new SaveDraftOrder(repository);
}

export function getOrdersUseCase(http: HttpClient): GetOrders {
  const repository = new ApiOrderRepository(http);
  return new GetOrders(repository);
}

export function submitOrderUseCase(http: HttpClient): SubmitOrder {
  const repository = new ApiOrderRepository(http);
  return new SubmitOrder(repository);
}

export function payOrderUseCase(http: HttpClient): PayOrder {
  const repository = new ApiOrderRepository(http);
  return new PayOrder(repository);
}

export function repayOrderUseCase(http: HttpClient): RepayOrder {
  const repository = new ApiOrderRepository(http);
  return new RepayOrder(repository);
}

export function getOrderPaymentsUseCase(http: HttpClient): GetOrderPayments {
  const repository = new ApiOrderRepository(http);
  return new GetOrderPayments(repository);
}

export function getOrderSpkUseCase(http: HttpClient): GetOrderSpk {
  const repository = new ApiOrderRepository(http);
  return new GetOrderSpk(repository);
}

export function updateOrderStatusUseCase(http: HttpClient): UpdateOrderStatus {
  const repository = new ApiOrderRepository(http);
  return new UpdateOrderStatus(repository);
}

export function getOrderByIdUseCase(http: HttpClient): GetOrderById {
  const repository = new ApiOrderRepository(http);
  return new GetOrderById(repository);
}

export function updateOrderUseCase(http: HttpClient): UpdateOrder {
  const repository = new ApiOrderRepository(http);
  return new UpdateOrder(repository);
}

export function getOrderReportWidgetsUseCase(http: HttpClient): GetOrderReportWidgets {
  const repository = new ApiOrderRepository(http);
  return new GetOrderReportWidgets(repository);
}

export function getSalesReportWidgetsUseCase(http: HttpClient): GetSalesReportWidgets {
  const repository = new ApiOrderRepository(http);
  return new GetSalesReportWidgets(repository);
}

export function getSalesTrendUseCase(http: HttpClient): GetSalesTrend {
  const repository = new ApiOrderRepository(http);
  return new GetSalesTrend(repository);
}

export function refundOrderUseCase(http: HttpClient): RefundOrder {
  const repository = new ApiOrderRepository(http);
  return new RefundOrder(repository);
}

export function getCategorySalesUseCase(http: HttpClient): GetCategorySales {
  const repository = new ApiOrderRepository(http);
  return new GetCategorySales(repository);
}

export function getProductSalesUseCase(http: HttpClient): GetProductSales {
  const repository = new ApiOrderRepository(http);
  return new GetProductSales(repository);
}

export function getPaymentSalesUseCase(http: HttpClient): GetPaymentSales {
  const repository = new ApiOrderRepository(http);
  return new GetPaymentSales(repository);
}

export function cancelOrderUseCase(http: HttpClient): CancelOrder {
  const repository = new ApiOrderRepository(http);
  return new CancelOrder(repository);
}

export function mergeOrderUseCase(http: HttpClient): MergeOrder {
  const repository = new ApiOrderRepository(http);
  return new MergeOrder(repository);
}

export function createDirectOrderUseCase(http: HttpClient): CreateDirectOrder {
  const repository = new ApiOrderRepository(http);
  return new CreateDirectOrder(repository);
}

export function createDataRepairOrderUseCase(http: HttpClient): CreateDataRepairOrder {
  const repository = new ApiOrderRepository(http);
  return new CreateDataRepairOrder(repository);
}

export function updatePaymentMethodUseCase(http: HttpClient): UpdatePaymentMethod {
  const repository = new ApiOrderRepository(http);
  return new UpdatePaymentMethod(repository);
}




