import React, { useState } from "react";
import { Dialog } from "@erp-digital-printing/ui/Dialog";
import { Button } from "@erp-digital-printing/ui/Button";
import {
  LuPencil,
  LuDollarSign,
  LuQrCode,
  LuCreditCard,
} from "@erp-digital-printing/ui/icons";
import type { ExpenseBill, ExpensePaymentHistory } from "../types/expenseTypes";

interface ExpenseEditPaymentMethodDialogProps {
  isOpen: boolean;
  onClose: () => void;
  bill: ExpenseBill | null;
  initialPayment: ExpensePaymentHistory | null;
  isSubmitting?: boolean;
  onConfirm: (expenseId: string, paymentId: string, newPaymentMethod: string) => void;
}

const PAYMENT_METHOD_OPTIONS = [
  { id: "cash", label: "Cash / Tunai", icon: LuDollarSign },
  { id: "qris", label: "QRIS", icon: LuQrCode },
  { id: "transfer", label: "Transfer Bank", icon: LuCreditCard },
] as const;

const getNormalizedMethod = (payment: ExpensePaymentHistory | null): string => {
  if (!payment) return "cash";
  if (payment.paymentMethod) return payment.paymentMethod.toLowerCase();
  const account = payment.paymentAccount.toLowerCase();
  if (account === "qris") return "qris";
  if (account === "cash") return "cash";
  return "transfer";
};

export const ExpenseEditPaymentMethodDialog: React.FC<
  ExpenseEditPaymentMethodDialogProps
> = ({
  isOpen,
  onClose,
  bill,
  initialPayment,
  isSubmitting = false,
  onConfirm,
}) => {
  const [selectedPayment, setSelectedPayment] = useState<ExpensePaymentHistory | null>(
    initialPayment,
  );
  const [newMethod, setNewMethod] = useState<string>(() =>
    getNormalizedMethod(initialPayment),
  );

  if (!bill || !selectedPayment) return null;

  const currentMethod = getNormalizedMethod(selectedPayment);
  const isUnchanged = newMethod.toLowerCase() === currentMethod;

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(val);

  const handleSelectPayment = (payment: ExpensePaymentHistory) => {
    setSelectedPayment(payment);
    setNewMethod(getNormalizedMethod(payment));
  };

  const handleSubmit = () => {
    if (!newMethod || isUnchanged) return;
    onConfirm(bill.id, selectedPayment.id, newMethod.toLowerCase());
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      className="rounded-lg p-6 bg-card border border-border/50 text-foreground max-w-md w-full"
      showCloseButton={true}
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-1 border-b border-border/30 pb-4">
          <h2 className="text-lg font-semibold tracking-tight text-foreground flex items-center gap-2">
            <LuPencil className="text-primary" size={18} />
            Ubah Metode Pembayaran (Kas Keluar)
          </h2>
          <p className="text-sm text-muted-foreground">
            Pilih metode pembayaran pengganti untuk rincian transaksi pengeluaran ini.
          </p>
        </div>

        {/* Info Box */}
        <div className="bg-muted/40 p-4 rounded-lg border border-border/50 space-y-2">
          <div className="flex justify-between items-center text-xs">
            <span className="text-muted-foreground font-medium">Nomor Nota:</span>
            <span className="font-mono font-bold text-foreground">
              {bill.billNumber}
            </span>
          </div>
          <div className="flex justify-between items-center text-xs">
            <span className="text-muted-foreground font-medium">Tipe Transaksi:</span>
            <span className="uppercase px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/10 text-rose-600 border border-rose-500/20">
              Pembayaran Pengeluaran (Kas Keluar)
            </span>
          </div>
          <div className="flex justify-between items-center text-xs">
            <span className="text-muted-foreground font-medium">Nominal:</span>
            <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
              - {formatCurrency(selectedPayment.amountPaid)}
            </span>
          </div>
          <div className="flex justify-between items-center text-xs">
            <span className="text-muted-foreground font-medium">Metode Saat Ini:</span>
            <span className="uppercase px-2 py-0.5 rounded text-[10px] font-bold bg-muted border border-border/50 text-foreground">
              {currentMethod}
            </span>
          </div>
        </div>

        {/* Multiple payments selector */}
        {bill.payments.length > 1 && (
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground block">
              Pilih Transaksi Pembayaran:
            </label>
            <div className="flex flex-col gap-1.5 max-h-40 overflow-y-auto pr-1">
              {bill.payments.map((p, idx) => {
                const isCurrent = selectedPayment.id === p.id;
                const methodLabel = getNormalizedMethod(p);
                return (
                  <button
                    key={p.id || idx}
                    type="button"
                    onClick={() => handleSelectPayment(p)}
                    className={`flex justify-between items-center p-2 rounded-lg border text-xs font-semibold transition-all text-left cursor-pointer ${
                      isCurrent
                        ? "border-primary bg-primary/10 text-primary ring-1 ring-primary"
                        : "border-border/60 hover:bg-muted/50 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span>#{idx + 1}</span>
                      <span className="text-[10px] text-muted-foreground">
                        {p.paymentDate}
                      </span>
                      <span className="uppercase px-1.5 py-0.5 rounded text-[9px] bg-muted border border-border/50 font-bold text-foreground">
                        {methodLabel}
                      </span>
                    </div>
                    <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
                      - {formatCurrency(p.amountPaid)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Payment Method Selector */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-foreground block">
            Pilih Metode Pembayaran Baru
          </label>
          <div className="grid grid-cols-3 gap-2">
            {PAYMENT_METHOD_OPTIONS.map((method) => {
              const Icon = method.icon;
              const isSelected = newMethod.toLowerCase() === method.id;
              return (
                <button
                  key={method.id}
                  type="button"
                  onClick={() => setNewMethod(method.id)}
                  className={`flex flex-col items-center justify-center p-3 rounded-lg border text-xs font-semibold gap-1.5 transition-all cursor-pointer ${
                    isSelected
                      ? "border-primary bg-primary/10 text-primary ring-1 ring-primary"
                      : "border-border/60 bg-card hover:bg-muted/50 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon size={18} />
                  <span className="text-[11px]">{method.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-border/30">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-md h-9 text-xs font-semibold"
            type="button"
          >
            Batal
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isSubmitting || isUnchanged}
            className="rounded-md h-9 text-xs font-semibold"
            type="button"
          >
            {isSubmitting ? (
              <div className="flex items-center gap-1.5">
                <div className="w-3.5 h-3.5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                <span>Menyimpan...</span>
              </div>
            ) : (
              <span>Simpan Perubahan</span>
            )}
          </Button>
        </div>
      </div>
    </Dialog>
  );
};
