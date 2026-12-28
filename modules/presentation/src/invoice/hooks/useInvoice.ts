import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useOrderDI } from "../../order/hooks/useOrderDI";
import { orderKeys } from "@infrastructure/order/keys";
import { useDebounce } from "../../shared/hooks/useDebounce";
import { toast } from "@erp-digital-printing/ui/Toast";
import { useProfile } from "@presentation/user/hooks/useProfile";
import {
  isAdministrator,
  isDataRepair,
} from "@presentation/shared/utils/role.utils";
import {
  REPAIR_JOB_PREFIX,
  DATA_REPAIR_TICKET_MIN,
  isRepairJobNumber,
  toLocalDateTimeString,
} from "@presentation/shared/utils/data-repair.utils";
import type { DateRange } from "@erp-digital-printing/ui/DateRangePicker";
import type { AppError } from "@core/shared/errors/domain.error";
import type {
  OrderModel,
  OrderSpkModel,
  OrderPaymentModel,
} from "@core/order/domains/models/order.model";
import type { PaginatedResponse } from "@core/shared/api/pagination";
import type {
  RepayPaymentInput,
  RefundOrderInput,
  OrderReportWidgetsModel,
} from "@core/order/domains/repositories/order.repository";

export interface InvoiceItem {
  id: string;
  productName: string;
  qty: number;
  pricePerUnit: number;
  subtotal: number;
  notes?: string;
  dimension?: string;
  lengthM?: number;
  widthM?: number;
  uom?: string;
}

export interface Invoice {
  id: string;
  invoiceNo: string;
  jobNumber: string;
  customerName: string;
  customerPhone: string;
  isReseller: boolean;
  createdAt: string;
  invoicedAt?: string | null;
  items: InvoiceItem[];
  paymentMethods: string[];
  refundMethods?: string[];
  totalAmount: number;
  amountPaid: number;
  remainingDebt: number;
  pendingRefund: number;
  hasRefund?: boolean;
  refundAmount?: number;
  status: "PAID" | "PARTIAL" | "UNPAID";
  orderStatus: string;
  designerName: string;
  cancelReason?: string | null;
  cancelledAt?: string | null;
  payments: OrderPaymentModel[];
  notes?: string;
  deadline?: string | null;
}

const formatCurrency = (val: number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(val);
};

const formatDateTime = (createdAt?: string, fallbackDate?: string) => {
  const targetStr = createdAt || fallbackDate;
  if (!targetStr) return "-";
  try {
    const dateObj = new Date(targetStr);
    if (isNaN(dateObj.getTime())) return targetStr;

    const day = String(dateObj.getDate()).padStart(2, "0");
    const month = String(dateObj.getMonth() + 1).padStart(2, "0");
    const year = dateObj.getFullYear();

    if (createdAt) {
      const hours = String(dateObj.getHours()).padStart(2, "0");
      const minutes = String(dateObj.getMinutes()).padStart(2, "0");
      const seconds = String(dateObj.getSeconds()).padStart(2, "0");
      return `${day}/${month}/${year}, ${hours}:${minutes}:${seconds}`;
    }
    return `${day}/${month}/${year}`;
  } catch {
    return targetStr;
  }
};

export const useInvoice = () => {
  const queryClient = useQueryClient();
  const { data: profile } = useProfile();
  const canRefund = isAdministrator(profile?.roles);
  // Sementara: akun data-repair hanya melihat & melunasi nota JOB-R/INV-R
  const isRepairMode = isDataRepair(profile?.roles);
  const [repairPayDate, setRepairPayDate] = useState<Date | undefined>(
    undefined,
  );
  const canCancel = isAdministrator(profile?.roles);

  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 750);
  // Sementara: data-repair tanpa kata kunci -> hanya nota JOB-R
  const listSearch =
    debouncedSearch || (isRepairMode ? REPAIR_JOB_PREFIX : undefined);
  const [dateRange, setDateRange] = useState<DateRange | undefined>(() => {
    const today = new Date();
    return {
      from: today,
      to: today,
    };
  });

  // Sementara: data-repair mulai dari rentang 14 Des s/d hari ini (sekali,
  // setelah profil termuat; tetap bisa diubah lewat filter).
  const [repairRangeApplied, setRepairRangeApplied] = useState(false);
  if (isRepairMode && !repairRangeApplied) {
    setRepairRangeApplied(true);
    setDateRange({ from: DATA_REPAIR_TICKET_MIN, to: new Date() });
  }

  const startDateStr = useMemo(() => {
    if (!dateRange?.from) return undefined;
    try {
      const d = dateRange.from;
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    } catch {
      return undefined;
    }
  }, [dateRange]);

  const endDateStr = useMemo(() => {
    if (!dateRange?.to) return undefined;
    try {
      const d = dateRange.to;
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    } catch {
      return undefined;
    }
  }, [dateRange]);

  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "PAID" | "UNPAID" | "PARTIALLY_REFUNDED"
  >("ALL");
  const [customerTypeFilter, setCustomerTypeFilter] = useState<
    "ALL" | "RESELLER" | "END_USER"
  >("ALL");
  const [orderStatusFilter, setOrderStatusFilter] = useState<
    "ALL" | "SUCCESS" | "REFUND" | "CANCELLED"
  >("SUCCESS");
  const [paymentMethodsFilter, setPaymentMethodsFilter] = useState<string[]>(
    [],
  );

  // Temporary filter states for draft selections before clicking 'Terapkan'
  const [tempStatusFilter, setTempStatusFilter] = useState<
    "ALL" | "PAID" | "UNPAID" | "PARTIALLY_REFUNDED"
  >("ALL");
  const [tempCustomerTypeFilter, setTempCustomerTypeFilter] = useState<
    "ALL" | "RESELLER" | "END_USER"
  >("ALL");
  const [tempOrderStatusFilter, setTempOrderStatusFilter] = useState<
    "ALL" | "SUCCESS" | "REFUND" | "CANCELLED"
  >("SUCCESS");
  const [tempPaymentMethodsFilter, setTempPaymentMethodsFilter] = useState<
    string[]
  >([]);

  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (statusFilter !== "ALL") count++;
    if (customerTypeFilter !== "ALL") count++;
    if (orderStatusFilter !== "SUCCESS") count++;
    if (paymentMethodsFilter.length > 0) count++;
    return count;
  }, [
    statusFilter,
    customerTypeFilter,
    orderStatusFilter,
    paymentMethodsFilter,
  ]);

  const mappedOrderStatus = useMemo(() => {
    if (orderStatusFilter === "SUCCESS") {
      return "IN_PRODUCTION,READY_FOR_PICKUP,COMPLETED";
    }
    if (orderStatusFilter === "REFUND") {
      return "REFUND";
    }
    if (orderStatusFilter === "CANCELLED") {
      return "CANCELLED";
    }
    return "IN_PRODUCTION,READY_FOR_PICKUP,COMPLETED,REFUND,CANCELLED";
  }, [orderStatusFilter]);

  const mappedPaymentStatus = useMemo(() => {
    if (statusFilter === "PAID") return "PAID";
    if (statusFilter === "UNPAID") return "PARTIAL_PAID,UNPAID";
    if (statusFilter === "PARTIALLY_REFUNDED") return "PARTIALLY_REFUNDED";
    return undefined; // ALL
  }, [statusFilter]);

  const mappedPaymentMethods = useMemo(() => {
    if (paymentMethodsFilter.length === 0) return undefined;
    return paymentMethodsFilter.join(",").toLowerCase();
  }, [paymentMethodsFilter]);

  // Pagination states
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Selection states for Dialogs
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isRefundOpen, setIsRefundOpen] = useState(false);
  const [isPayOpen, setIsPayOpen] = useState(false);
  const [isSpkOpen, setIsSpkOpen] = useState(false);
  const [selectedSpkCategory, setSelectedSpkCategory] = useState<string | null>(
    null,
  );
  const [isSpkPreviewOpen, setIsSpkPreviewOpen] = useState(false);
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);

  // Quick Payment form states
  const [payAmount, setPayAmount] = useState<number>(0);
  // Kosong = belum dipilih; metode pelunasan & refund wajib dipilih manual
  // (sebelumnya default cash dan sering terlewat).
  const [payMethod, setPayMethod] = useState<string>("");
  const [isSplitPayment, setIsSplitPayment] = useState<boolean>(false);
  const [splitAmounts, setSplitAmounts] = useState<{
    cash: number;
    transfer: number;
    qris: number;
  }>({ cash: 0, transfer: 0, qris: 0 });

  // Receipt print tendered & change states
  const [receiptTenderedAmount, setReceiptTenderedAmount] = useState<number>(0);
  const [receiptChangeAmount, setReceiptChangeAmount] = useState<number>(0);

  // Refund form states
  const [refundAmount, setRefundAmount] = useState<number>(0);
  const [refundMethod, setRefundMethod] = useState<string>("");
  const [refundReason, setRefundReason] = useState<string>("");

  // Cancel form states & Dialog flags
  const [isCancelOpen, setIsCancelOpen] = useState<boolean>(false);
  const [isCancelPaidWarningOpen, setIsCancelPaidWarningOpen] =
    useState<boolean>(false);
  const [cancelReason, setCancelReason] = useState<string>("");

  // Edit Payment Method Dialog states
  const [isEditPaymentMethodOpen, setIsEditPaymentMethodOpen] =
    useState<boolean>(false);
  const [editingPayment, setEditingPayment] =
    useState<OrderPaymentModel | null>(null);
  const [editPaymentMethod, setEditPaymentMethod] = useState<string>("cash");

  const outstandingAmount = useMemo(() => {
    if (!selectedInvoice) return 0;
    return selectedInvoice.remainingDebt;
  }, [selectedInvoice]);

  const totalSplitInput = useMemo(() => {
    return splitAmounts.cash + splitAmounts.transfer + splitAmounts.qris;
  }, [splitAmounts]);

  const payChangeAmount = useMemo(() => {
    if (!isSplitPayment && payMethod === "CASH" && payAmount > outstandingAmount) {
      return payAmount - outstandingAmount;
    }
    return 0;
  }, [isSplitPayment, payMethod, payAmount, outstandingAmount]);

  const remainingOutstanding = useMemo(() => {
    const appliedAmount = isSplitPayment
      ? totalSplitInput
      : Math.min(payAmount, outstandingAmount);
    return Math.max(0, outstandingAmount - appliedAmount);
  }, [outstandingAmount, isSplitPayment, totalSplitInput, payAmount]);

  const {
    getOrdersUseCase,
    repayOrderUseCase,
    refundOrderUseCase,
    cancelOrderUseCase,
    getOrderPaymentsUseCase,
    getOrderSpkUseCase,
    getOrderReportWidgetsUseCase,
    updateOrderStatusUseCase,
    updatePaymentMethodUseCase,
  } = useOrderDI();

  // Fetch SPK from backend when the modal is open
  const { data: spkResponse, isLoading: isLoadingSpk } = useQuery<
    OrderSpkModel,
    AppError
  >({
    queryKey: orderKeys.spk(selectedInvoice?.id ?? ""),
    queryFn: () => getOrderSpkUseCase.execute(selectedInvoice!.id),
    enabled: isSpkOpen && !!selectedInvoice?.id,
    staleTime: 5000,
    refetchOnWindowFocus: false,
  });

  // Fetch Payment History from backend when the detail or receipt modal is open
  const { data: payments, isLoading: isLoadingPayments } = useQuery<
    OrderPaymentModel[],
    AppError
  >({
    queryKey: orderKeys.payments(selectedInvoice?.id ?? ""),
    queryFn: () => getOrderPaymentsUseCase.execute(selectedInvoice!.id),
    enabled: (isDetailOpen || isReceiptOpen) && !!selectedInvoice?.id,
    staleTime: 5000,
    refetchOnWindowFocus: false,
  });

  const groupedPayments = useMemo(() => {
    if (!payments) return [];

    // Group by payment_number
    const map = new Map<number, typeof payments>();
    payments.forEach((p) => {
      const num = p.payment_number || 1; // Fallback to 1 if missing
      if (!map.has(num)) {
        map.set(num, []);
      }
      map.get(num)!.push(p);
    });

    // Convert map to array and sort by payment_number
    return Array.from(map.entries())
      .map(([payment_number, pays]) => {
        const totalAmount = pays.reduce((sum, p) => sum + p.amount, 0);
        const created_at = pays[0]?.created_at;
        const cashier_name = pays[0]?.cashier_name;
        const methods = pays.map((p) => p.payment_method).join(", ");
        const payment_type = pays[0]?.payment_type;

        return {
          id: pays[0]?.id ?? "",
          payment_number,
          payment_type,
          methods,
          totalAmount,
          created_at,
          cashier_name,
          details: pays,
        };
      })
      .sort((a, b) => a.payment_number - b.payment_number);
  }, [payments]);

  // Fetch real order data from backend API with dynamic pagination
  const {
    data: response,
    isLoading,
    refetch,
  } = useQuery<PaginatedResponse<OrderModel>, AppError>({
    queryKey: orderKeys.list({
      page,
      limit: pageSize,
      status: mappedOrderStatus,
      payment_status: mappedPaymentStatus,
      search: listSearch,
      start_date: startDateStr,
      end_date: endDateStr,
      customer_type:
        customerTypeFilter !== "ALL"
          ? customerTypeFilter.toLowerCase()
          : undefined,
      payment_methods: mappedPaymentMethods,
      date_by: "invoice",
    }),
    queryFn: () =>
      getOrdersUseCase.execute({
        page,
        limit: pageSize,
        status: mappedOrderStatus,
        payment_status: mappedPaymentStatus,
        search: listSearch,
        start_date: startDateStr,
        end_date: endDateStr,
        customer_type:
          customerTypeFilter !== "ALL"
            ? customerTypeFilter.toLowerCase()
            : undefined,
        payment_methods: mappedPaymentMethods,
        date_by: "invoice",
      }),
    staleTime: 5000,
    gcTime: 15_000,
    refetchOnWindowFocus: false,
  });

  // Fetch Reports Widgets from backend
  const { data: widgetsData, isLoading: isLoadingWidgets } = useQuery<
    OrderReportWidgetsModel,
    AppError
  >({
    queryKey: orderKeys.reportWidgets({
      status: mappedOrderStatus,
      payment_status: mappedPaymentStatus,
      search: debouncedSearch || undefined,
      start_date: startDateStr,
      end_date: endDateStr,
      customer_type:
        customerTypeFilter !== "ALL"
          ? customerTypeFilter.toLowerCase()
          : undefined,
      payment_method: mappedPaymentMethods,
      date_by: "invoice",
    }),
    queryFn: () =>
      getOrderReportWidgetsUseCase.execute({
        status: mappedOrderStatus,
        payment_status: mappedPaymentStatus,
        search: debouncedSearch || undefined,
        start_date: startDateStr,
        end_date: endDateStr,
        customer_type:
          customerTypeFilter !== "ALL"
            ? customerTypeFilter.toLowerCase()
            : undefined,
        payment_method: mappedPaymentMethods,
        date_by: "invoice",
      }),
    staleTime: 5000,
    gcTime: 15_000,
    refetchOnWindowFocus: false,
  });

  // Purely computed invoices state from API response
  const invoices = useMemo((): Invoice[] => {
    return (response?.data ?? [])
      .filter((order) => !isRepairMode || isRepairJobNumber(order.job_number))
      .map((order): Invoice => {
      // Format backend date to localized Indonesian date: prefer invoiced_at for invoice, fallback to created_at
      const rawDate = order.invoiced_at || order.created_at;
      const formattedDate = formatDateTime(rawDate);

      return {
        id: order.id,
        invoiceNo: order.invoice_number || order.job_number,
        jobNumber: order.job_number,
        customerName: order.customer_name || "Customer Walk In",
        customerPhone: order.customer_phone || "-",
        isReseller: !!order.reseller_id,
        createdAt: formattedDate,
        invoicedAt: order.invoiced_at ? formatDateTime(order.invoiced_at) : null,
        items: (order.order_items ?? []).map((item) => {
          let dimensionText = "Pcs";
          if (item.uom === "m2") {
            dimensionText = `${item.length_m || 0} x ${item.width_m || 0} m (m²)`;
          } else if (item.uom === "m_lari") {
            dimensionText = `${item.length_m || 0} m (m_lari)`;
          } else if (item.uom === "box") {
            dimensionText = "Box";
          } else if (item.uom === "lembar") {
            dimensionText = "Lembar A3+";
          }

          return {
            id: item.id,
            productName:
              item.variant_name &&
              item.variant_name.toLowerCase() !== "default"
                ? `${item.product_name} (${item.variant_name})`
                : item.product_name,
            qty: item.quantity,
            pricePerUnit: item.price_per_unit || 0,
            subtotal: item.subtotal || 0,
            notes: item.production_notes || "-",
            dimension: dimensionText,
            lengthM: item.length_m,
            widthM: item.width_m,
            uom: item.uom,
          };
        }),
        totalAmount: order.grand_total || 0,
        amountPaid: order.amount_paid || 0,
        remainingDebt:
          order.remaining_debt !== undefined
            ? order.remaining_debt
            : order.status === "REFUND" || order.status === "CANCELLED"
              ? 0
              : Math.max(0, (order.grand_total || 0) - (order.amount_paid || 0)),
        pendingRefund:
          order.pending_refund ??
          (order.status === "REFUND" ? order.amount_paid || 0 : 0),
        hasRefund:
          order.has_refund ??
          Boolean(order.order_payments?.some((p) => p.payment_type === "REFUND")),
        refundAmount:
          order.refund_amount ??
          (order.order_payments
            ?.filter((p) => p.payment_type === "REFUND")
            .reduce((sum, p) => sum + p.amount, 0) || 0),
        paymentMethods: Array.from(
          new Set(
            (order.order_payments ?? [])
              .filter((pay) => pay.payment_type !== "REFUND")
              .map((pay) => pay.payment_method.toUpperCase())
              .filter(Boolean),
          ),
        ),
        refundMethods: Array.from(
          new Set(
            (order.order_payments ?? [])
              .filter((pay) => pay.payment_type === "REFUND")
              .map((pay) => pay.payment_method.toUpperCase())
              .filter(Boolean),
          ),
        ),
        status:
          (order.remaining_debt !== undefined && order.remaining_debt <= 0.01) ||
          order.payment_status === "PAID"
            ? "PAID"
            : order.payment_status === "PARTIAL_PAID"
              ? "PARTIAL"
              : "UNPAID",
        orderStatus: order.status,
        designerName: order.designer_name || "CS",
        cancelReason: order.cancel_reason ?? null,
        cancelledAt: order.cancelled_at ?? null,
        payments: order.order_payments ?? [],
        notes: order.notes,
        deadline: order.deadline ? formatDateTime(order.deadline) : null,
      };
    });
  }, [response, isRepairMode]);

  // Get active items for the selected SPK category from backend data
  const activeSpkCategoryItems = useMemo(() => {
    if (!spkResponse || !selectedSpkCategory) return [];
    const cat = spkResponse.spk_by_category.find(
      (c) => c.category_name === selectedSpkCategory,
    );
    return cat ? cat.items : [];
  }, [spkResponse, selectedSpkCategory]);

  // Invoices are already filtered on the backend side
  const filteredInvoices = invoices;

  // Statistics Computations
  const stats = useMemo(() => {
    if (widgetsData) {
      return {
        totalSales: widgetsData.omset_penjualan || 0,
        totalReceivable: widgetsData.total_piutang || 0,
        unpaidCount: widgetsData.belum_lunas_count || 0,
      };
    }

    const unpaidCount = filteredInvoices.filter(
      (i) => i.status !== "PAID",
    ).length;
    const totalReceivable = filteredInvoices.reduce(
      (sum, i) => sum + i.remainingDebt,
      0,
    );
    const totalSales = filteredInvoices.reduce(
      (sum, i) => sum + i.totalAmount,
      0,
    );

    return {
      totalSales,
      totalReceivable,
      unpaidCount,
    };
  }, [widgetsData, filteredInvoices]);

  const handleOpenPay = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setPayAmount(invoice.remainingDebt);
    setPayMethod("");
    setIsSplitPayment(false);
    setSplitAmounts({ cash: 0, transfer: 0, qris: 0 });
    setReceiptTenderedAmount(0);
    setReceiptChangeAmount(0);
    setRepairPayDate(undefined);
    setIsPayOpen(true);
  };

  // Mutation to process quick payment (pelunasan) in backend
  const processPaymentMutation = useMutation<
    void,
    AppError,
    { id: string; payload: RepayPaymentInput }
  >({
    mutationFn: ({ id, payload }) => repayOrderUseCase.execute(id, payload),
    onSuccess: () => {
      refetch();
      setIsPayOpen(false);
      toast.success(
        "Pelunasan Berhasil",
        `Pembayaran pelunasan untuk nota ${selectedInvoice?.invoiceNo} berhasil disimpan.`,
      );
    },
    onError: (error) => {
      toast.error(
        "Pelunasan Gagal",
        error.message ||
          "Terjadi kesalahan saat memproses pelunasan di server.",
      );
    },
  });

  // Mutation to process refund in backend
  const processRefundMutation = useMutation<
    void,
    AppError,
    { id: string; payload: RefundOrderInput }
  >({
    mutationFn: ({ id, payload }) => refundOrderUseCase.execute(id, payload),
    onSuccess: () => {
      refetch();
      setIsRefundOpen(false);
      toast.success(
        "Refund Berhasil",
        `Pengajuan refund untuk nota ${selectedInvoice?.invoiceNo} berhasil disimpan.`,
      );
    },
    onError: (error) => {
      toast.error(
        "Refund Gagal",
        error.message || "Terjadi kesalahan saat memproses refund di server.",
      );
    },
  });

  const handleProcessRefund = () => {
    if (!selectedInvoice) return;

    if (!canRefund) {
      toast.error(
        "Akses Ditolak",
        "Hanya administrator yang diizinkan untuk melakukan refund invoice.",
      );
      return;
    }

    if (!refundMethod) {
      toast.error(
        "Metode Refund Belum Dipilih",
        "Pilih metode refund: Cash, Transfer, atau QRIS.",
      );
      return;
    }

    if (refundAmount <= 0) {
      toast.error("Refund Gagal", "Nominal refund harus lebih dari 0.");
      return;
    }

    if (refundAmount > selectedInvoice.amountPaid) {
      toast.error(
        "Refund Gagal",
        `Nominal refund tidak boleh melebihi jumlah yang sudah dibayar (${formatCurrency(selectedInvoice.amountPaid)}).`,
      );
      return;
    }

    if (!refundReason.trim()) {
      toast.error("Refund Gagal", "Alasan refund wajib diisi.");
      return;
    }

    const payload: RefundOrderInput = {
      payment_method: refundMethod.toLowerCase(),
      amount: refundAmount,
      reason: refundReason.trim(),
    };

    processRefundMutation.mutate({
      id: selectedInvoice.id,
      payload,
    });
  };

  // Mutation to cancel order in backend
  const cancelOrderMutation = useMutation<
    void,
    AppError,
    { id: string; reason: string }
  >({
    mutationFn: ({ id, reason }) => cancelOrderUseCase.execute(id, { reason }),
    onSuccess: () => {
      refetch();
      setIsCancelOpen(false);
      setCancelReason("");
      toast.success(
        "Transaksi Dibatalkan",
        `Transaksi nota ${selectedInvoice?.invoiceNo} berhasil dibatalkan.`,
      );
    },
    onError: (error) => {
      toast.error(
        "Pembatalan Gagal",
        error.message ||
          "Terjadi kesalahan saat membatalkan transaksi di server.",
      );
    },
  });

  // Mutation to update payment method in backend
  const updatePaymentMethodMutation = useMutation<
    OrderModel,
    AppError,
    { orderId: string; paymentId: string; paymentMethod: string }
  >({
    mutationFn: ({ orderId, paymentId, paymentMethod }) =>
      updatePaymentMethodUseCase.execute(orderId, paymentId, paymentMethod),
    onSuccess: () => {
      if (selectedInvoice?.id) {
        queryClient.invalidateQueries({
          queryKey: orderKeys.payments(selectedInvoice.id),
        });
      }
      queryClient.invalidateQueries({
        queryKey: orderKeys.lists(),
      });
      queryClient.invalidateQueries({
        queryKey: orderKeys.details(),
      });
      refetch();
      setIsEditPaymentMethodOpen(false);
      setEditingPayment(null);
      toast.success(
        "Metode Bayar Diperbarui",
        "Metode pembayaran transaksi berhasil diperbarui.",
      );
    },
    onError: (error) => {
      toast.error(
        "Gagal Mengubah Metode Bayar",
        error.message ||
          "Terjadi kesalahan saat mengubah metode pembayaran di server.",
      );
    },
  });

  const handleOpenEditPaymentMethod = (payment: OrderPaymentModel) => {
    setEditingPayment(payment);
    setEditPaymentMethod(payment.payment_method.toLowerCase());
    setIsEditPaymentMethodOpen(true);
  };

  const handleOpenEditPaymentForInvoice = async (
    invoice: Invoice,
    targetType?: "PAYMENT" | "REFUND",
  ) => {
    setSelectedInvoice(invoice);
    let pays = invoice.payments ?? [];
    if (pays.length === 0) {
      try {
        pays = await getOrderPaymentsUseCase.execute(invoice.id);
      } catch {
        pays = [];
      }
    }

    if (pays.length === 0) {
      toast.error(
        "Pembayaran Kosong",
        "Invoice ini belum memiliki catatan riwayat pembayaran.",
      );
      return;
    }

    let targetPayment: OrderPaymentModel | undefined;
    if (targetType === "REFUND") {
      targetPayment = pays.find((p) => p.payment_type === "REFUND");
    } else if (targetType === "PAYMENT") {
      targetPayment = pays.find((p) => p.payment_type !== "REFUND");
    }

    const selected = targetPayment || pays[0];
    if (!selected) {
      toast.error(
        "Pembayaran Kosong",
        "Data transaksi pembayaran tidak ditemukan.",
      );
      return;
    }

    setEditingPayment(selected);
    setEditPaymentMethod(selected.payment_method.toLowerCase());
    setIsEditPaymentMethodOpen(true);
  };

  const handleSelectEditingPayment = (payment: OrderPaymentModel) => {
    setEditingPayment(payment);
    setEditPaymentMethod(payment.payment_method.toLowerCase());
  };

  const handleCloseEditPaymentMethod = () => {
    setIsEditPaymentMethodOpen(false);
    setEditingPayment(null);
  };

  const handleProcessUpdatePaymentMethod = () => {
    if (!selectedInvoice || !editingPayment) return;

    if (!editPaymentMethod) {
      toast.error(
        "Validasi Gagal",
        "Pilih metode pembayaran yang valid.",
      );
      return;
    }

    if (
      editPaymentMethod.toLowerCase() ===
      editingPayment.payment_method.toLowerCase()
    ) {
      toast.info(
        "Tidak Ada Perubahan",
        "Metode pembayaran yang dipilih sama dengan metode saat ini.",
      );
      return;
    }

    updatePaymentMethodMutation.mutate({
      orderId: selectedInvoice.id,
      paymentId: editingPayment.id,
      paymentMethod: editPaymentMethod.toLowerCase(),
    });
  };

  const handleOpenCancel = (inv: Invoice) => {
    if (!canCancel) {
      toast.error(
        "Akses Ditolak",
        "Hanya administrator yang diizinkan untuk membatalkan invoice.",
      );
      return;
    }

    setSelectedInvoice(inv);
    if (inv.amountPaid > 0) {
      setIsCancelPaidWarningOpen(true);
    } else {
      setCancelReason("");
      setIsCancelOpen(true);
    }
  };

  const handleSwitchToRefund = () => {
    if (!selectedInvoice) return;
    setIsCancelPaidWarningOpen(false);
    setRefundAmount(selectedInvoice.amountPaid);
    setRefundMethod("");
    setRefundReason("");
    setIsRefundOpen(true);
  };

  const handleProcessCancel = () => {
    if (!selectedInvoice) return;

    if (!canCancel) {
      toast.error(
        "Akses Ditolak",
        "Hanya administrator yang diizinkan untuk membatalkan invoice.",
      );
      return;
    }

    if (!cancelReason.trim()) {
      toast.error("Pembatalan Gagal", "Alasan pembatalan transaksi wajib diisi.");
      return;
    }

    cancelOrderMutation.mutate({
      id: selectedInvoice.id,
      reason: cancelReason.trim(),
    });
  };

  const handleProcessPayment = () => {
    if (!selectedInvoice) return;

    if (!isSplitPayment && !payMethod) {
      toast.error(
        "Metode Pembayaran Belum Dipilih",
        "Pilih metode pembayaran: Cash, Transfer, atau QRIS.",
      );
      return;
    }

    const isCashSingle = !isSplitPayment && payMethod === "CASH";
    const actualPayAmount = isCashSingle
      ? Math.min(payAmount, outstandingAmount)
      : payAmount;
    const calculatedChange = isCashSingle
      ? Math.max(0, payAmount - outstandingAmount)
      : 0;

    if (!isCashSingle && !isSplitPayment && payAmount > outstandingAmount) {
      toast.error(
        "Nominal berlebih",
        `Jumlah pembayaran non-tunai melebihi sisa tagihan (${formatCurrency(outstandingAmount)}).`,
      );
      return;
    }

    const payments = isSplitPayment
      ? [
          { payment_method: "cash", amount_paid: splitAmounts.cash },
          { payment_method: "transfer", amount_paid: splitAmounts.transfer },
          { payment_method: "qris", amount_paid: splitAmounts.qris },
        ].filter((p) => p.amount_paid > 0)
      : [
          {
            payment_method: payMethod.toLowerCase(),
            amount_paid: actualPayAmount,
          },
        ];

    if (payments.length === 0 || (!isSplitPayment && actualPayAmount <= 0)) {
      toast.error(
        "Nominal pelunasan tidak valid",
        "Silakan masukkan nominal pembayaran.",
      );
      return;
    }

    const totalToPay = payments.reduce((sum, p) => sum + p.amount_paid, 0);
    if (totalToPay > outstandingAmount) {
      toast.error(
        "Nominal berlebih",
        `Jumlah pembayaran melebihi sisa tagihan (${formatCurrency(outstandingAmount)}).`,
      );
      return;
    }

    // Set tendered and change amount for receipt printing
    setReceiptTenderedAmount(isCashSingle ? payAmount : actualPayAmount);
    setReceiptChangeAmount(calculatedChange);

    if (isRepairMode && !repairPayDate) {
      toast.error("Input Wajib", "Tanggal & jam pelunasan asli wajib diisi!");
      return;
    }

    const payload: RepayPaymentInput = {
      payments,
      ...(isRepairMode && repairPayDate
        ? { transaction_date: toLocalDateTimeString(repairPayDate) }
        : {}),
    };

    processPaymentMutation.mutate({
      id: selectedInvoice.id,
      payload,
    });
  };

  const handlePrintInvoice = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setReceiptTenderedAmount(invoice.amountPaid);
    setReceiptChangeAmount(0);
    setIsReceiptOpen(true);
  };

  const handlePrintSpk = (category: string) => {
    setSelectedSpkCategory(category);
    setIsSpkPreviewOpen(true);
  };

  return {
    // Sementara: data-repair
    isRepairMode,
    repairPayDate,
    setRepairPayDate,
    // Search & Filters
    searchQuery,
    setSearchQuery,
    dateRange,
    setDateRange,
    statusFilter,
    setStatusFilter,
    customerTypeFilter,
    setCustomerTypeFilter,
    orderStatusFilter,
    setOrderStatusFilter,
    paymentMethodsFilter,
    setPaymentMethodsFilter,
    tempStatusFilter,
    setTempStatusFilter,
    tempCustomerTypeFilter,
    setTempCustomerTypeFilter,
    tempOrderStatusFilter,
    setTempOrderStatusFilter,
    tempPaymentMethodsFilter,
    setTempPaymentMethodsFilter,
    isFilterOpen,
    setIsFilterOpen,
    activeFiltersCount,

    // Pagination
    page,
    setPage,
    pageSize,
    setPageSize,

    // Selection / Dialog flags
    selectedInvoice,
    setSelectedInvoice,
    isDetailOpen,
    setIsDetailOpen,
    isRefundOpen,
    setIsRefundOpen,
    isPayOpen,
    setIsPayOpen,
    isSpkOpen,
    setIsSpkOpen,
    selectedSpkCategory,
    setSelectedSpkCategory,
    isSpkPreviewOpen,
    setIsSpkPreviewOpen,
    isReceiptOpen,
    setIsReceiptOpen,
    isPrinting,
    setIsPrinting,

    // Payment Form state
    payAmount,
    setPayAmount,
    payMethod,
    setPayMethod,
    isSplitPayment,
    setIsSplitPayment,
    splitAmounts,
    setSplitAmounts,

    // Receipt print tendered & change states
    receiptTenderedAmount,
    setReceiptTenderedAmount,
    receiptChangeAmount,
    setReceiptChangeAmount,
    payChangeAmount,

    // Refund Form state
    refundAmount,
    setRefundAmount,
    refundMethod,
    setRefundMethod,
    refundReason,
    setRefundReason,

    // Cancel Form state & Dialog flags
    isCancelOpen,
    setIsCancelOpen,
    isCancelPaidWarningOpen,
    setIsCancelPaidWarningOpen,
    cancelReason,
    setCancelReason,

    // Edit Payment Method state & Dialog flags
    isEditPaymentMethodOpen,
    setIsEditPaymentMethodOpen,
    editingPayment,
    editPaymentMethod,
    setEditPaymentMethod,
    handleOpenEditPaymentMethod,
    handleOpenEditPaymentForInvoice,
    handleSelectEditingPayment,
    handleCloseEditPaymentMethod,
    handleProcessUpdatePaymentMethod,
    updatePaymentMethodMutation,
    isUpdatingPaymentMethod: updatePaymentMethodMutation.isPending,

    // Computed / Query responses
    invoices,
    isLoading,
    refetch,
    spkResponse,
    isLoadingSpk,
    activeSpkCategoryItems,
    payments,
    isLoadingPayments,
    groupedPayments,
    widgetsData,
    isLoadingWidgets,
    stats,
    outstandingAmount,
    totalSplitInput,
    remainingOutstanding,
    response,

    // Actions / Handlers
    handleOpenPay,
    handleProcessPayment,
    handleProcessRefund,
    handleOpenCancel,
    handleSwitchToRefund,
    handleProcessCancel,
    handlePrintInvoice,
    handlePrintSpk,
    processPaymentMutation,
    processRefundMutation,
    cancelOrderMutation,
    isCancelling: cancelOrderMutation.isPending,

    // Role permissions & Profile
    canRefund,
    canCancel,
    profile,

    // Helpers
    formatCurrency,
    formatDateTime,
  };
};
