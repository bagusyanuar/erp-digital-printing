import { createHttpClient } from "@infrastructure/libs/http";
import {
  createLoginUseCase,
  createRefreshUseCase,
  createLogoutUseCase,
} from "@infrastructure/auth/containers/auth.container";
import { useAuthStore } from "@presentation/auth/stores/auth.store";
import type { AppContainer } from "@presentation/shared/di/DIContext";
import { getResellerUseCase, createResellerUseCase, getResellerByIdUseCase, updateResellerUseCase, deleteResellerUseCase } from "@infrastructure/reseller/containers/reseller.container";
import { getSupplierUseCase, createSupplierUseCase, getSupplierByIdUseCase, updateSupplierUseCase, deleteSupplierUseCase, reorderSupplierUseCase } from "@infrastructure/supplier/containers/supplier.container";
import { createExpenseUseCase, getExpensesUseCase, getExpenseByIdUseCase, getExpenseReportWidgetsUseCase, getExpenseAnalyticsSummaryUseCase, payExpenseUseCase, updateExpensePaymentMethodUseCase, cancelExpenseUseCase, getCategoryExpensesUseCase, exportExpenseReportUseCase } from "@infrastructure/expense/containers/expense.container";
import { getCapitalTransactionsUseCase, createCapitalTransactionUseCase, deleteCapitalTransactionUseCase } from "@infrastructure/capital/containers/capital.container";
import { getFundTransfersUseCase, createFundTransferUseCase, getFundTransferWidgetsUseCase } from "@infrastructure/fund-transfer/containers/fund-transfer.container";
import { getDashboardWidgetsUseCase, getWeeklyRevenueUseCase } from "@infrastructure/dashboard/containers/dashboard.container";
import { getProfitLossUseCase, getProfitLossTrendUseCase, exportSalesReportUseCase, exportProfitLossUseCase } from "@infrastructure/report/containers/report.container";
import {
  getCustomerReceivablesUseCase,
  getSettledReceivablesUseCase,
  getCustomerReceivableSummaryUseCase,
  payCustomerInvoiceUseCase,
} from "@infrastructure/receivable/containers/receivable.container";
import {
  getVendorPayablesUseCase,
  getSettledPayablesUseCase,
  getVendorPayableSummaryUseCase,
  payVendorExpenseUseCase,
} from "@infrastructure/payable/containers/payable.container";


import { getCategoryUseCase, createCategoryUseCase, getCategoryByIdUseCase, updateCategoryUseCase, assignSPKCategoryUseCase, deleteCategoryUseCase, reorderCategoryUseCase } from "@infrastructure/category/containers/category.container";
import {
  getExpenseCategoriesUseCase,
  createExpenseCategoryUseCase,
  getExpenseCategoryByIdUseCase,
  updateExpenseCategoryUseCase,
  deleteExpenseCategoryUseCase,
  reorderExpenseCategoryUseCase,
} from "@infrastructure/expense-category/containers/expense-category.container";
import { getAttributeUseCase, createAttributeUseCase, getAttributeByIdUseCase, updateAttributeUseCase, deleteAttributeUseCase } from "@infrastructure/attribute/containers/attribute.container";
import { getProductUseCase, createProductUseCase, getProductByIdUseCase, updateProductUseCase, deleteProductUseCase, reorderProductUseCase } from "@infrastructure/product/containers/product.container";
import { saveDraftUseCase, getOrdersUseCase, submitOrderUseCase, payOrderUseCase, repayOrderUseCase, refundOrderUseCase, cancelOrderUseCase, getOrderPaymentsUseCase, getOrderSpkUseCase, updateOrderStatusUseCase, getOrderByIdUseCase, updateOrderUseCase, getOrderReportWidgetsUseCase, getSalesReportWidgetsUseCase, getSalesTrendUseCase, getCategorySalesUseCase, getPaymentSalesUseCase, getProductSalesUseCase, mergeOrderUseCase, createDirectOrderUseCase, createDataRepairOrderUseCase, updatePaymentMethodUseCase } from "@infrastructure/order/containers/order.container";
import { getCashFlowReportUseCase, getCashFlowSummaryUseCase, createCashFlowAdjustmentUseCase, getCashAccountsUseCase, exportCashFlowUseCase } from "@infrastructure/cash-flow/containers/cash-flow.container";
import {
  getUsersUseCase,
  createUserUseCase,
  updateUserUseCase,
  changeUserPasswordUseCase,
  deleteUserUseCase,
  getRolesUseCase,
  getProfileUseCase,
} from "@infrastructure/user/containers/user.container";

/**
 * createAppContainer
 *
 * Pusat perakitan seluruh dependency aplikasi (Composition Root).
 * Cukup tambahkan property baru saat modul baru dibuat.
 */
export function createAppContainer(): AppContainer {
  const httpClient = createHttpClient(
    () => useAuthStore.getState().accessToken,
    (token) => useAuthStore.getState().setToken(token),
    () => useAuthStore.getState().clearToken(),
  );

  return {
    auth: {
      loginUseCase: createLoginUseCase(httpClient),
      refreshUseCase: createRefreshUseCase(httpClient),
      logoutUseCase: createLogoutUseCase(httpClient),
    },
    reseller: {
      getResellersUseCase: getResellerUseCase(httpClient),
      createResellerUseCase: createResellerUseCase(httpClient),
      getResellerByIdUseCase: getResellerByIdUseCase(httpClient),
      updateResellerUseCase: updateResellerUseCase(httpClient),
      deleteResellerUseCase: deleteResellerUseCase(httpClient),
    },
    category: {
      getCategoriesUseCase: getCategoryUseCase(httpClient),
      createCategoryUseCase: createCategoryUseCase(httpClient),
      getCategoryByIdUseCase: getCategoryByIdUseCase(httpClient),
      updateCategoryUseCase: updateCategoryUseCase(httpClient),
      assignSPKCategoryUseCase: assignSPKCategoryUseCase(httpClient),
      deleteCategoryUseCase: deleteCategoryUseCase(httpClient),
      reorderCategoryUseCase: reorderCategoryUseCase(httpClient),
    },
    expenseCategory: {
      getExpenseCategoriesUseCase: getExpenseCategoriesUseCase(httpClient),
      createExpenseCategoryUseCase: createExpenseCategoryUseCase(httpClient),
      getExpenseCategoryByIdUseCase: getExpenseCategoryByIdUseCase(httpClient),
      updateExpenseCategoryUseCase: updateExpenseCategoryUseCase(httpClient),
      deleteExpenseCategoryUseCase: deleteExpenseCategoryUseCase(httpClient),
      reorderExpenseCategoryUseCase: reorderExpenseCategoryUseCase(httpClient),
    },
    attribute: {
      getAttributesUseCase: getAttributeUseCase(httpClient),
      createAttributeUseCase: createAttributeUseCase(httpClient),
      getAttributeByIdUseCase: getAttributeByIdUseCase(httpClient),
      updateAttributeUseCase: updateAttributeUseCase(httpClient),
      deleteAttributeUseCase: deleteAttributeUseCase(httpClient),
    },
    product: {
      getProductsUseCase: getProductUseCase(httpClient),
      createProductUseCase: createProductUseCase(httpClient),
      getProductByIdUseCase: getProductByIdUseCase(httpClient),
      updateProductUseCase: updateProductUseCase(httpClient),
      deleteProductUseCase: deleteProductUseCase(httpClient),
      reorderProductUseCase: reorderProductUseCase(httpClient),
    },
    order: {
      saveDraftOrderUseCase: saveDraftUseCase(httpClient),
      getOrdersUseCase: getOrdersUseCase(httpClient),
      submitOrderUseCase: submitOrderUseCase(httpClient),
      payOrderUseCase: payOrderUseCase(httpClient),
      repayOrderUseCase: repayOrderUseCase(httpClient),
      refundOrderUseCase: refundOrderUseCase(httpClient),
      cancelOrderUseCase: cancelOrderUseCase(httpClient),
      getOrderPaymentsUseCase: getOrderPaymentsUseCase(httpClient),
      getOrderSpkUseCase: getOrderSpkUseCase(httpClient),
      updateOrderStatusUseCase: updateOrderStatusUseCase(httpClient),
      getOrderByIdUseCase: getOrderByIdUseCase(httpClient),
      updateOrderUseCase: updateOrderUseCase(httpClient),
      getOrderReportWidgetsUseCase: getOrderReportWidgetsUseCase(httpClient),
      getSalesReportWidgetsUseCase: getSalesReportWidgetsUseCase(httpClient),
      getSalesTrendUseCase: getSalesTrendUseCase(httpClient),
      getCategorySalesUseCase: getCategorySalesUseCase(httpClient),
      getProductSalesUseCase: getProductSalesUseCase(httpClient),
      getPaymentSalesUseCase: getPaymentSalesUseCase(httpClient),
      mergeOrderUseCase: mergeOrderUseCase(httpClient),
      createDirectOrderUseCase: createDirectOrderUseCase(httpClient),
      createDataRepairOrderUseCase: createDataRepairOrderUseCase(httpClient),
      updatePaymentMethodUseCase: updatePaymentMethodUseCase(httpClient),
    },
    cashFlow: {
      getCashFlowReportUseCase: getCashFlowReportUseCase(httpClient),
      getCashFlowSummaryUseCase: getCashFlowSummaryUseCase(httpClient),
      createCashFlowAdjustmentUseCase: createCashFlowAdjustmentUseCase(httpClient),
      getCashAccountsUseCase: getCashAccountsUseCase(httpClient),
      exportCashFlowUseCase: exportCashFlowUseCase(httpClient),
    },
    user: {
      getUsersUseCase: getUsersUseCase(httpClient),
      createUserUseCase: createUserUseCase(httpClient),
      updateUserUseCase: updateUserUseCase(httpClient),
      changeUserPasswordUseCase: changeUserPasswordUseCase(httpClient),
      deleteUserUseCase: deleteUserUseCase(httpClient),
      getRolesUseCase: getRolesUseCase(httpClient),
      getProfileUseCase: getProfileUseCase(httpClient),
    },
    supplier: {
      getSuppliersUseCase: getSupplierUseCase(httpClient),
      createSupplierUseCase: createSupplierUseCase(httpClient),
      getSupplierByIdUseCase: getSupplierByIdUseCase(httpClient),
      updateSupplierUseCase: updateSupplierUseCase(httpClient),
      deleteSupplierUseCase: deleteSupplierUseCase(httpClient),
      reorderSupplierUseCase: reorderSupplierUseCase(httpClient),
    },
    expense: {
      createExpenseUseCase: createExpenseUseCase(httpClient),
      getExpensesUseCase: getExpensesUseCase(httpClient),
      getExpenseByIdUseCase: getExpenseByIdUseCase(httpClient),
      getExpenseReportWidgetsUseCase: getExpenseReportWidgetsUseCase(httpClient),
      getExpenseAnalyticsSummaryUseCase: getExpenseAnalyticsSummaryUseCase(httpClient),
      payExpenseUseCase: payExpenseUseCase(httpClient),
      updateExpensePaymentMethodUseCase: updateExpensePaymentMethodUseCase(httpClient),
      cancelExpenseUseCase: cancelExpenseUseCase(httpClient),
      getCategoryExpensesUseCase: getCategoryExpensesUseCase(httpClient),
      exportExpenseReportUseCase: exportExpenseReportUseCase(httpClient),
    },
    capital: {
      getCapitalTransactionsUseCase: getCapitalTransactionsUseCase(httpClient),
      createCapitalTransactionUseCase: createCapitalTransactionUseCase(httpClient),
      deleteCapitalTransactionUseCase: deleteCapitalTransactionUseCase(httpClient),
    },
    fundTransfer: {
      getFundTransfersUseCase: getFundTransfersUseCase(httpClient),
      createFundTransferUseCase: createFundTransferUseCase(httpClient),
      getFundTransferWidgetsUseCase: getFundTransferWidgetsUseCase(httpClient),
    },
    dashboard: {
      getDashboardWidgetsUseCase: getDashboardWidgetsUseCase(httpClient),
      getWeeklyRevenueUseCase: getWeeklyRevenueUseCase(httpClient),
    },
    report: {
      getProfitLossUseCase: getProfitLossUseCase(httpClient),
      getProfitLossTrendUseCase: getProfitLossTrendUseCase(httpClient),
      exportSalesReportUseCase: exportSalesReportUseCase(httpClient),
      exportProfitLossUseCase: exportProfitLossUseCase(httpClient),
    },
    receivable: {
      getCustomerReceivablesUseCase: getCustomerReceivablesUseCase(httpClient),
      getSettledReceivablesUseCase: getSettledReceivablesUseCase(httpClient),
      getCustomerReceivableSummaryUseCase: getCustomerReceivableSummaryUseCase(httpClient),
      payCustomerInvoiceUseCase: payCustomerInvoiceUseCase(httpClient),
    },
    payable: {
      getVendorPayablesUseCase: getVendorPayablesUseCase(httpClient),
      getSettledPayablesUseCase: getSettledPayablesUseCase(httpClient),
      getVendorPayableSummaryUseCase: getVendorPayableSummaryUseCase(httpClient),
      payVendorExpenseUseCase: payVendorExpenseUseCase(httpClient),
    },
  };
}
