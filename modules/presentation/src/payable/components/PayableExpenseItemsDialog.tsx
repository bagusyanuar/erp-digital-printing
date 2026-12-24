import React from "react";
import { Dialog } from "@erp-digital-printing/ui/Dialog";
import { Button } from "@erp-digital-printing/ui/Button";
import {
  LuReceipt,
  LuBanknote,
  LuCircleCheck,
  LuClock,
  LuCalendar,
  LuFileText,
} from "@erp-digital-printing/ui/icons";
import type {
  VendorPayableModel,
  PayableExpenseItemModel,
} from "@core/payable/domains/models/payable.model";
import { usePayableExpenseDetail } from "../hooks/usePayables";

interface PayableExpenseItemsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  vendor: VendorPayableModel | null;
  expense: PayableExpenseItemModel | null;
  onPayExpense?: (vendor: VendorPayableModel, expense: PayableExpenseItemModel) => void;
}

const formatCurrency = (val: number): string => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(val);
};

const formatDate = (dateStr: string): string => {
  if (!dateStr) return "-";
  try {
    const datePart = dateStr.split(" ")[0]?.split("T")[0];
    if (!datePart) return dateStr;
    const parts = datePart.split("-");
    if (parts.length === 3) {
      const [year, month, day] = parts;
      return `${day}/${month}/${year}`;
    }
    return dateStr;
  } catch {
    return dateStr;
  }
};

export const PayableExpenseItemsDialog: React.FC<PayableExpenseItemsDialogProps> = ({
  isOpen,
  onClose,
  vendor,
  expense,
  onPayExpense,
}) => {
  const expenseId = isOpen && expense ? expense.id : null;
  const {
    data: detail,
    isLoading,
    isError,
    error,
    refetch,
  } = usePayableExpenseDetail(expenseId);

  if (!vendor || !expense) return null;

  const items = detail?.items ?? [];
  const discount = detail?.discount ?? 0;
  const subtotalItems = items.reduce((sum, item) => sum + item.amount, 0);

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      showCloseButton={true}
      className="max-w-2xl w-full p-6 rounded-2xl border-border/50 bg-card text-foreground"
    >
      <div className="space-y-5">
        {/* Header */}
        <div className="border-b border-border/30 pb-4 pr-10">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
              <LuReceipt size={20} />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-semibold tracking-tight text-foreground">
                  Detail Item Nota {expense.expenseNumber}
                </h2>
                {expense.remainingAmount === 0 ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                    <LuCircleCheck size={11} />
                    Lunas
                  </span>
                ) : expense.amountPaid > 0 ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                    <LuClock size={11} />
                    Sebagian
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-muted text-muted-foreground border border-border/40">
                    <LuClock size={11} />
                    Belum Dibayar
                  </span>
                )}
              </div>

              <div className="text-xs text-muted-foreground flex items-center gap-3 flex-wrap">
                <span className="font-medium text-foreground/80">{vendor.vendorName}</span>
                {expense.referenceNumber && (
                  <span className="px-1.5 py-0.5 rounded bg-muted font-mono text-[11px]">
                    Ref: {expense.referenceNumber}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <LuCalendar size={12} />
                  {formatDate(expense.expenseDate)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Notes */}
        {(detail?.description || expense.notes) && (
          <div className="px-3.5 py-2.5 rounded-lg bg-muted/30 border border-border/40 text-xs text-muted-foreground">
            <span className="font-semibold text-foreground/80">Catatan Nota: </span>
            <span className="italic">{detail?.description || expense.notes}</span>
          </div>
        )}

        {/* Item List */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Daftar Item Dibeli
            </h3>
            {!isLoading && !isError && (
              <span className="text-xs text-muted-foreground font-medium">
                {items.length} item
              </span>
            )}
          </div>

          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={`item-skeleton-${idx}`}
                  className="animate-pulse p-3.5 rounded-lg border border-border/40 bg-muted/20 flex items-center justify-between gap-4"
                >
                  <div className="space-y-2 flex-1">
                    <div className="h-4 w-48 bg-muted rounded" />
                    <div className="h-3 w-28 bg-muted/70 rounded" />
                  </div>
                  <div className="h-4 w-24 bg-muted rounded" />
                </div>
              ))}
            </div>
          ) : isError ? (
            <div className="p-6 rounded-lg border border-destructive/30 bg-destructive/5 text-center space-y-3">
              <p className="text-sm font-medium text-destructive">
                Gagal memuat detail item nota
              </p>
              <p className="text-xs text-muted-foreground">
                {error instanceof Error ? error.message : "Terjadi kesalahan saat mengambil data."}
              </p>
              <Button variant="outline" size="sm" onClick={() => refetch()} className="rounded-md">
                Coba Lagi
              </Button>
            </div>
          ) : items.length === 0 ? (
            <div className="p-8 rounded-lg border border-border/40 bg-muted/20 text-center space-y-1.5">
              <div className="h-9 w-9 rounded-full bg-muted/50 flex items-center justify-center mx-auto text-muted-foreground">
                <LuFileText size={18} />
              </div>
              <p className="text-sm font-medium text-foreground">
                Tidak ada rincian item pada nota ini
              </p>
              <p className="text-xs text-muted-foreground">
                Data transaksi tidak memiliki daftar item terpisah.
              </p>
            </div>
          ) : (
            <div className="max-h-[300px] overflow-y-auto rounded-lg border border-border/50 divide-y divide-border/40">
              {items.map((item, idx) => (
                <div
                  key={item.id}
                  className="p-3.5 flex items-start justify-between gap-4 bg-card hover:bg-muted/20 transition-colors"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-start gap-2">
                      <span className="text-xs font-mono text-muted-foreground pt-0.5">
                        {idx + 1}.
                      </span>
                      <span className="text-sm font-medium text-foreground break-words">
                        {item.description || "-"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap pl-5">
                      {item.categoryName && (
                        <span className="text-[11px] px-2 py-0.5 rounded bg-muted text-muted-foreground font-medium">
                          {item.categoryName}
                        </span>
                      )}
                      {item.categoryGroup && (
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                            item.categoryGroup === "PRODUCTION"
                              ? "bg-primary/10 text-primary border-primary/20"
                              : "bg-secondary text-secondary-foreground border-border/40"
                          }`}
                        >
                          {item.categoryGroup === "PRODUCTION" ? "Produksi" : "Operasional"}
                        </span>
                      )}
                      {item.productCategoryName && (
                        <span className="text-[11px] text-muted-foreground">
                          • {item.productCategoryName}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-sm font-semibold text-foreground shrink-0">
                    {formatCurrency(item.amount)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Summary */}
        <div className="p-3.5 rounded-lg bg-muted/30 border border-border/40 space-y-1.5 text-xs">
          {discount > 0 && (
            <>
              <div className="flex justify-between items-center text-muted-foreground">
                <span>Subtotal Item</span>
                <span>{formatCurrency(subtotalItems)}</span>
              </div>
              <div className="flex justify-between items-center text-emerald-600 dark:text-emerald-400">
                <span>Diskon</span>
                <span>- {formatCurrency(discount)}</span>
              </div>
            </>
          )}
          <div className="flex justify-between items-center text-foreground font-semibold">
            <span>Total Tagihan Nota</span>
            <span>{formatCurrency(expense.totalAmount)}</span>
          </div>
          <div className="flex justify-between items-center text-emerald-600 dark:text-emerald-400">
            <span>Sudah Dibayar</span>
            <span>{formatCurrency(expense.amountPaid)}</span>
          </div>
          <div className="flex justify-between items-center text-amber-600 dark:text-amber-500 font-bold text-sm pt-1 border-t border-border/30">
            <span>Sisa Hutang</span>
            <span>{formatCurrency(expense.remainingAmount)}</span>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/30">
          {expense.remainingAmount > 0 && onPayExpense && (
            <Button
              size="sm"
              className="gap-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-md"
              onClick={() => onPayExpense(vendor, expense)}
            >
              <LuBanknote size={15} />
              <span>Bayar Nota</span>
            </Button>
          )}
          <Button variant="secondary" onClick={onClose} className="rounded-md">
            Tutup
          </Button>
        </div>
      </div>
    </Dialog>
  );
};
