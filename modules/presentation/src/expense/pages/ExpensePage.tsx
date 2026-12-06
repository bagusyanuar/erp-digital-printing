import React, { useState, useMemo } from "react";
import { Button } from "@erp-digital-printing/ui/Button";
import { TextField } from "@erp-digital-printing/ui/TextField";
import { Card, CardHeader, CardContent } from "@erp-digital-printing/ui/Card";
import { LuPlus, LuSearch, LuCreditCard } from "@erp-digital-printing/ui/icons";
import {
  DateRangePicker,
  type DateRange,
} from "@erp-digital-printing/ui/DateRangePicker";
import { toast } from "@erp-digital-printing/ui/Toast";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import type { AppError } from "@core/shared/errors/domain.error";
import { useExpenseDI } from "../hooks/useExpenseDI";
import { expenseKeys } from "@infrastructure/expense/keys";
import { cashFlowKeys } from "@infrastructure/cash-flow/keys/cash-flow.key";
import { useExpenseCategoryDI } from "@presentation/expense-category/hooks/useExpenseCategoryDI";
import { expenseCategoryKeys } from "@infrastructure/expense-category/keys";
import { useDebounce } from "../../shared/hooks/useDebounce";
import { useProfile } from "../../user/hooks/useProfile";
import { isAdministrator } from "../../shared/utils/role.utils";

import { ExpenseBillTable } from "../components/ExpenseBillTable";
import { ExpenseFormDialog } from "../components/ExpenseFormDialog";
import { ExpensePaymentDialog } from "../components/ExpensePaymentDialog";
import { ExpenseDetailDialog } from "../components/ExpenseDetailDialog";
import { ExpenseCancelDialog } from "../components/ExpenseCancelDialog";
import { ExpenseEditPaymentMethodDialog } from "../components/ExpenseEditPaymentMethodDialog";
import type { ExpenseBill, ExpensePaymentHistory } from "../types/expenseTypes";

const ExpensePage = () => {
  const { data: profile } = useProfile();
  const isSuperAdmin = isAdministrator(profile?.roles);

  const queryClient = useQueryClient();
  const {
    getExpensesUseCase,
    getExpenseAnalyticsSummaryUseCase,
    payExpenseUseCase,
    updateExpensePaymentMethodUseCase,
    cancelExpenseUseCase,
  } = useExpenseDI();

  // Filters & Pagination State
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 750);
  const [dateRange, setDateRange] = useState<DateRange | undefined>(() => {
    const today = new Date();
    return {
      from: today,
      to: today,
    };
  });

  // Dialog States
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [isEditPaymentMethodOpen, setIsEditPaymentMethodOpen] = useState(false);
  const [selectedBill, setSelectedBill] = useState<ExpenseBill | null>(null);
  const [editingPayment, setEditingPayment] = useState<ExpensePaymentHistory | null>(null);
  const [isReadOnly, setIsReadOnly] = useState(false);

  const toLocalDateString = (d: Date): string => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const queryParams = useMemo(
    () => ({
      page,
      limit: pageSize,
      search: debouncedSearch.trim() || undefined,
      startDate: dateRange?.from
        ? toLocalDateString(dateRange.from)
        : undefined,
      endDate: dateRange?.to ? toLocalDateString(dateRange.to) : undefined,
    }),
    [page, pageSize, debouncedSearch, dateRange],
  );

  const { data: response, isLoading } = useQuery({
    queryKey: expenseKeys.list(queryParams),
    queryFn: () => getExpensesUseCase.execute(queryParams),
    staleTime: 30_000,
  });

  const summaryParams = useMemo(
    () => ({
      startDate: dateRange?.from
        ? toLocalDateString(dateRange.from)
        : undefined,
      endDate: dateRange?.to ? toLocalDateString(dateRange.to) : undefined,
    }),
    [dateRange],
  );

  const { data: summaryData } = useQuery({
    queryKey: [...expenseKeys.all, "summary", summaryParams],
    queryFn: () => getExpenseAnalyticsSummaryUseCase.execute(summaryParams),
    staleTime: 30_000,
  });

  // Category lookup for badge & item details
  const { getExpenseCategoriesUseCase } = useExpenseCategoryDI();
  const { data: categoriesData } = useQuery({
    queryKey: expenseCategoryKeys.list({ limit: 100 }),
    queryFn: () => getExpenseCategoriesUseCase.execute({ limit: 100 }),
    staleTime: 60_000,
  });

  const categoryMap = useMemo(() => {
    const map = new Map<string, { name: string; group: "PRODUCTION" | "OPERATIONAL" }>();
    if (categoriesData?.data) {
      for (const cat of categoriesData.data) {
        map.set(cat.id, { name: cat.name, group: cat.group });
      }
    }
    return map;
  }, [categoriesData]);

  const bills = useMemo((): ExpenseBill[] => {
    if (!response?.data) return [];
    return response.data.map((item) => ({
      id: item.id,
      billNumber: item.invoiceNumber,
      expenseNumber: item.expenseNumber,
      date:
        (item.createdAt ? item.createdAt.split("T")[0] : null) ??
        toLocalDateString(new Date()),
      createdAt: item.createdAt,
      supplierName: item.vendorName,
      discount: item.discount,
      ...(item.supplierId ? { supplierId: item.supplierId } : {}),
      totalAmount: item.totalAmount,
      paidAmount: item.paidAmount,
      paymentStatus: item.paymentStatus,
      description: item.description,
      items: item.items.map((it) => {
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
      payments: item.payments.map((p) => {
        const normalizedMethod = p.paymentMethod.toLowerCase();
        return {
          id: p.id,
          expenseBillId: item.id,
          paymentDate:
            (p.paymentDate ? p.paymentDate.split("T")[0] : null) ??
            toLocalDateString(new Date()),
          paymentAccount:
            normalizedMethod === "cash"
              ? "Cash"
              : normalizedMethod === "qris"
                ? "QRIS"
                : "Transfer",
          paymentMethod: normalizedMethod,
          amountPaid: p.amount,
        };
      }),
    }));
  }, [response, categoryMap]);

  const totalEntries = response?.total ?? 0;

  // Actions
  const handleOpenCreate = () => {
    setSelectedBill(null);
    setIsReadOnly(false);
    setIsFormOpen(true);
  };

  const handleOpenDetail = (bill: ExpenseBill) => {
    setSelectedBill(bill);
    setIsDetailOpen(true);
  };

  const handleOpenPay = (bill: ExpenseBill) => {
    setSelectedBill(bill);
    setIsPaymentOpen(true);
  };

  const handleOpenEditPaymentMethod = (
    bill: ExpenseBill,
    payment: ExpensePaymentHistory,
  ) => {
    if (!isSuperAdmin) {
      toast.error(
        "Akses Ditolak",
        "Hanya administrator yang memiliki hak akses untuk mengubah metode pembayaran pengeluaran.",
      );
      return;
    }
    setSelectedBill(bill);
    setEditingPayment(payment);
    setIsEditPaymentMethodOpen(true);
  };

  const updatePaymentMethodMutation = useMutation({
    mutationFn: ({
      expenseId,
      paymentId,
      paymentMethod,
    }: {
      expenseId: string;
      paymentId: string;
      paymentMethod: string;
    }) =>
      updateExpensePaymentMethodUseCase.execute(
        expenseId,
        paymentId,
        paymentMethod,
      ),
    onSuccess: (updatedExpense) => {
      queryClient.invalidateQueries({ queryKey: expenseKeys.all });
      queryClient.invalidateQueries({ queryKey: cashFlowKeys.all });
      setSelectedBill((prev) => {
        if (!prev || prev.id !== updatedExpense.id) return prev;
        return {
          ...prev,
          payments: updatedExpense.payments.map((p) => {
            const normalizedMethod = p.paymentMethod.toLowerCase();
            return {
              id: p.id,
              expenseBillId: updatedExpense.id,
              paymentDate:
                (p.paymentDate ? p.paymentDate.split("T")[0] : null) ??
                toLocalDateString(new Date()),
              paymentAccount:
                normalizedMethod === "cash"
                  ? "Cash"
                  : normalizedMethod === "qris"
                    ? "QRIS"
                    : "Transfer",
              paymentMethod: normalizedMethod,
              amountPaid: p.amount,
            };
          }),
        };
      });
      toast.success(
        "Berhasil",
        "Metode pembayaran pengeluaran berhasil diperbarui.",
      );
      setIsEditPaymentMethodOpen(false);
      setEditingPayment(null);
    },
    onError: (error: AppError) => {
      toast.error(
        "Gagal",
        error.message || "Gagal mengubah metode pembayaran pengeluaran.",
      );
    },
  });

  const handleConfirmUpdatePaymentMethod = (
    expenseId: string,
    paymentId: string,
    newPaymentMethod: string,
  ) => {
    updatePaymentMethodMutation.mutate({
      expenseId,
      paymentId,
      paymentMethod: newPaymentMethod,
    });
  };

  const cancelMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      cancelExpenseUseCase.execute(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: expenseKeys.all });
      queryClient.invalidateQueries({ queryKey: cashFlowKeys.all });
      toast.success("Berhasil", "Nota pengeluaran berhasil dibatalkan.");
      setIsCancelOpen(false);
      setSelectedBill(null);
    },
    onError: (error: AppError) => {
      toast.error("Gagal", error.message || "Gagal membatalkan nota pengeluaran.");
    },
  });

  const handleCancelBill = (bill: ExpenseBill) => {
    if (!isSuperAdmin) {
      toast.error(
        "Akses Ditolak",
        "Hanya administrator yang memiliki hak akses untuk membatalkan nota pengeluaran.",
      );
      return;
    }
    setSelectedBill(bill);
    setIsCancelOpen(true);
  };

  const handleConfirmCancel = (billId: string, reason: string) => {
    cancelMutation.mutate({ id: billId, reason });
  };

  const payMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { payments: { amount: number; paymentMethod: "cash" | "transfer" }[] } }) =>
      payExpenseUseCase.execute(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: expenseKeys.all });
      toast.success("Berhasil", "Pembayaran cicilan berhasil dicatat.");
      setIsPaymentOpen(false);
    },
    onError: (error: AppError) => {
      toast.error("Gagal", error.message || "Gagal mencatat pembayaran.");
    },
  });

  const handleSaveBill = () => {
    queryClient.invalidateQueries({ queryKey: expenseKeys.all });
  };

  const handleSavePayment = (
    billId: string,
    payment: { paymentDate: string; paymentAccount: string; amountPaid: number }
  ) => {
    const paymentMethod = payment.paymentAccount.toLowerCase() === "cash" ? "cash" : "transfer";
    payMutation.mutate({
      id: billId,
      payload: {
        payments: [
          {
            amount: payment.amountPaid,
            paymentMethod,
          },
        ],
      },
    });
  };

  // Removed client-side filteredBills logic since filtering is now handled server-side via React Query

  return (
    <div className="p-6 space-y-8 font-sans bg-background min-h-screen animate-in fade-in duration-700">
      {/* Header Section & Widget */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1 flex-1">
          <h1 className="text-3xl font-black tracking-tight text-foreground flex items-center gap-3">
            <LuCreditCard className="text-primary" size={32} />
            Pencatatan Pengeluaran
          </h1>
          <p className="text-muted-foreground font-medium">
            Kelola faktur, nota belanja, dan pencatatan utang/cicilan
            pengeluaran secara terpadu.
          </p>
        </div>

        {/* Single Widget Total Pengeluaran */}
        <div className="shrink-0 w-full md:w-[380px]">
          <Card className="w-full rounded-3xl border-border/50 overflow-hidden relative shadow-sm hover:shadow-md transition-all duration-300 bg-gradient-to-br from-card via-card to-primary/5">
            <CardContent className="p-6 flex items-center justify-between">
              <div className="space-y-2">
                <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
                  Total Pengeluaran Per periode
                </span>
                <h3 className="text-2xl font-black text-foreground tracking-tight">
                  {new Intl.NumberFormat("id-ID", {
                    style: "currency",
                    currency: "IDR",
                    maximumFractionDigits: 0,
                  }).format(summaryData?.totalExpense ?? 0)}
                </h3>
                <p className="text-[10px] text-muted-foreground flex items-center gap-1 font-medium">
                  Akumulasi nilai seluruh nota tagihan
                </p>
              </div>
              <div className="h-12 w-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shadow-sm">
                <LuCreditCard size={24} />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Action Bar (Search & Button) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="text-sm font-semibold text-muted-foreground bg-muted px-4 py-2 rounded-2xl border border-border/40">
          Daftar Transaksi Nota Belanja
        </div>

        <Button
          className="h-10 px-5 rounded-xl font-bold bg-primary text-primary-foreground shadow-lg shadow-primary/20 hover:scale-105 active:scale-95 transition-all flex items-center gap-2 shrink-0 self-end sm:self-auto"
          onClick={handleOpenCreate}
        >
          <LuPlus size={18} />
          Catat Nota Baru
        </Button>
      </div>

      {/* Main Content Card */}
      <Card className="rounded-3xl overflow-hidden shadow-sm border-border/50">
        <CardHeader className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-border/30 p-6 bg-card">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md w-full">
            <TextField
              placeholder="Cari nomor nota, supplier, atau deskripsi item..."
              prefixIcon={LuSearch}
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              className="w-full h-10"
            />
          </div>

          {/* Date Range Picker */}
          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <DateRangePicker
              value={dateRange}
              onChange={setDateRange}
              isClearable
              className="w-full sm:w-[260px] h-10 rounded-xl"
            />
          </div>
        </CardHeader>

        {/* Dynamic Table Content */}
        <CardContent className="p-0">
          <ExpenseBillTable
            bills={bills}
            page={page}
            pageSize={pageSize}
            totalEntries={totalEntries}
            isLoading={isLoading}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            onDetail={handleOpenDetail}
            onPay={handleOpenPay}
            onEditPaymentMethod={isSuperAdmin ? handleOpenEditPaymentMethod : undefined}
            onCancel={handleCancelBill}
            canCancel={isSuperAdmin}
          />
        </CardContent>
      </Card>

      <ExpenseFormDialog
        key={
          isFormOpen
            ? selectedBill
              ? `edit-${selectedBill.id}`
              : "new-bill"
            : "closed-form"
        }
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        bill={selectedBill}
        readOnly={isReadOnly}
        onSave={handleSaveBill}
      />

      {/* Expense Detail Dialog */}
      <ExpenseDetailDialog
        key={isDetailOpen ? `detail-${selectedBill?.id}` : "closed-detail"}
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        bill={selectedBill}
        onEditPaymentMethod={isSuperAdmin ? handleOpenEditPaymentMethod : undefined}
      />

      {/* Expense Edit Payment Method Dialog */}
      <ExpenseEditPaymentMethodDialog
        key={
          isEditPaymentMethodOpen
            ? `edit-method-${selectedBill?.id}-${editingPayment?.id}`
            : "closed-edit-method"
        }
        isOpen={isEditPaymentMethodOpen}
        onClose={() => {
          setIsEditPaymentMethodOpen(false);
          setEditingPayment(null);
        }}
        bill={selectedBill}
        initialPayment={editingPayment}
        isSubmitting={updatePaymentMethodMutation.isPending}
        onConfirm={handleConfirmUpdatePaymentMethod}
      />

      {/* Expense Payment Dialog */}
      <ExpensePaymentDialog
        key={isPaymentOpen ? `pay-${selectedBill?.id}` : "closed-payment"}
        isOpen={isPaymentOpen}
        onClose={() => setIsPaymentOpen(false)}
        bill={selectedBill}
        onSavePayment={handleSavePayment}
      />

      {/* Expense Cancel Dialog */}
      <ExpenseCancelDialog
        key={isCancelOpen ? `cancel-${selectedBill?.id}` : "closed-cancel"}
        isOpen={isCancelOpen}
        onClose={() => setIsCancelOpen(false)}
        bill={selectedBill}
        isSubmitting={cancelMutation.isPending}
        onConfirmCancel={handleConfirmCancel}
      />
    </div>
  );
};

export default ExpensePage;
