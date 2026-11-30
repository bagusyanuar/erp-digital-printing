import React, { useState } from "react";
import { Dialog } from "@erp-digital-printing/ui/Dialog";
import { Button } from "@erp-digital-printing/ui/Button";
import { TextField } from "@erp-digital-printing/ui/TextField";
import { Label } from "@erp-digital-printing/ui/Label";
import {
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@erp-digital-printing/ui/Card";
import { LuX, LuBan, LuInfo } from "@erp-digital-printing/ui/icons";
import type { ExpenseBill } from "../types/expenseTypes";

interface ExpenseCancelDialogProps {
  isOpen: boolean;
  onClose: () => void;
  bill: ExpenseBill | null;
  isSubmitting?: boolean;
  onConfirmCancel: (billId: string, reason: string) => void;
}

export const ExpenseCancelDialog: React.FC<ExpenseCancelDialogProps> = ({
  isOpen,
  onClose,
  bill,
  isSubmitting = false,
  onConfirmCancel,
}) => {
  const [reason, setReason] = useState("");

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(val);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bill || isSubmitting) return;
    onConfirmCancel(bill.id, reason.trim());
  };

  return (
    <Dialog isOpen={isOpen} onClose={onClose} size="md" showCloseButton={false}>
      <form onSubmit={handleSubmit}>
        <CardHeader className="px-6 py-5 border-b border-border/50 flex flex-row items-start justify-between gap-4">
          <div className="space-y-0.5">
            <CardTitle
              variant="h4"
              weight="semibold"
              className="text-lg tracking-tight text-rose-500 flex items-center gap-2"
            >
              <LuBan className="h-5 w-5" />
              Batalkan Nota Pengeluaran
            </CardTitle>
            <CardDescription className="text-sm">
              Nota yang dibatalkan tidak akan dihitung dalam laporan pengeluaran maupun hutang.
            </CardDescription>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-lg text-muted-foreground hover:bg-muted active:scale-90 transition-all -mr-2 -mt-0.5"
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
          >
            <LuX className="h-4 w-4" />
          </Button>
        </CardHeader>

        <CardContent className="px-6 py-5 space-y-4">
          {bill && (
            <div className="bg-muted/30 p-4 rounded-2xl border border-border/40 space-y-2 text-xs">
              <div className="flex justify-between text-muted-foreground">
                <span>No. Nota:</span>
                <span className="font-bold text-foreground">{bill.billNumber}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Supplier / Vendor:</span>
                <span className="font-semibold text-foreground">
                  {bill.supplierName || "-"}
                </span>
              </div>
              <div className="border-t border-border/20 pt-2 flex justify-between font-bold text-foreground">
                <span>Total Tagihan:</span>
                <span>{formatCurrency(bill.totalAmount)}</span>
              </div>
              <div className="flex justify-between text-emerald-500 font-semibold">
                <span>Dana Dikembalikan ke Kas:</span>
                <span>{formatCurrency(bill.paidAmount)}</span>
              </div>
            </div>
          )}

          {bill && bill.paidAmount > 0 && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-400">
              <LuInfo className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Saldo akun kas akan dikembalikan otomatis dan dicatat sebagai jurnal balik (DEBIT) pada Cash Flow sesuai metode pembayaran masing-masing.
              </span>
            </div>
          )}

          <div className="space-y-2">
            <Label className="text-sm font-semibold">
              Alasan Pembatalan <span className="text-muted-foreground font-normal">(Opsional)</span>
            </Label>
            <TextField
              type="text"
              placeholder="Contoh: Salah input nominal / transaksi batal..."
              className="border-border/50 focus:bg-background transition-all"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={isSubmitting}
              autoFocus
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Tutup
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={isSubmitting}
              className="gap-2"
            >
              <LuBan className="h-4 w-4" />
              {isSubmitting ? "Membatalkan..." : "Ya, Batalkan Nota"}
            </Button>
          </div>
        </CardContent>
      </form>
    </Dialog>
  );
};
