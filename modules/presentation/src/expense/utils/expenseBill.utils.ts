import type { ExpenseModel } from "@core/expense/domains/models/expense.model";
import type { ExpenseBill } from "../types/expenseTypes";

export type ExpenseCategoryLookup = Map<
  string,
  { name: string; group: "PRODUCTION" | "OPERATIONAL" }
>;

const toLocalDateString = (d: Date): string => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const toDateOnly = (value?: string): string =>
  (value ? value.split("T")[0] : null) ?? toLocalDateString(new Date());

const toPaymentAccount = (method: string): string => {
  if (method === "cash") return "Cash";
  if (method === "qris") return "QRIS";
  return "Transfer";
};

/**
 * Maps an expense from the API to the bill shape used by the expense dialogs.
 * Shared by every page that opens ExpenseDetailDialog so item groups
 * (PRODUCTION / OPERATIONAL) are rendered the same everywhere.
 */
export const mapExpenseToBill = (
  item: ExpenseModel,
  categoryMap: ExpenseCategoryLookup,
): ExpenseBill => ({
  id: item.id,
  billNumber: item.invoiceNumber,
  expenseNumber: item.expenseNumber,
  date: toDateOnly(item.createdAt),
  createdAt: item.createdAt,
  supplierName: item.vendorName,
  discount: item.discount,
  ...(item.supplierId ? { supplierId: item.supplierId } : {}),
  totalAmount: item.totalAmount,
  paidAmount: item.paidAmount,
  paymentStatus: item.paymentStatus,
  description: item.description,
  items: (item.items || []).map((it) => {
    const catInfo = categoryMap.get(it.expenseCategoryId);
    return {
      id: it.id,
      description: it.description,
      amount: it.amount,
      categoryId: it.expenseCategoryId,
      categoryName: it.categoryName || catInfo?.name || "Kategori",
      expenseType: it.categoryGroup || catInfo?.group || "OPERATIONAL",
      productCategoryName: it.productCategoryName,
    };
  }),
  payments: (item.payments || []).map((p) => {
    const normalizedMethod = p.paymentMethod.toLowerCase();
    return {
      id: p.id,
      expenseBillId: item.id,
      paymentDate: toDateOnly(p.paymentDate),
      paymentAccount: toPaymentAccount(normalizedMethod),
      paymentMethod: normalizedMethod,
      amountPaid: p.amount,
    };
  }),
});
