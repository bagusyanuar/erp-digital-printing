import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useReceivableDI } from "./useReceivableDI";
import { receivableKeys } from "@infrastructure/receivable/keys/receivable.key";
import type {
  CustomerReceivableParams,
  SettledReceivableParams,
  PayCustomerInvoiceInput,
  ExportReceivableParams,
} from "@core/receivable/applications/inputs/receivable.input";
import type {
  CustomerReceivableModel,
  CustomerReceivableSummaryModel,
  ReceivableInvoiceItemModel,
  SettledInvoiceReceivableModel,
} from "@core/receivable/domains/models/receivable.model";
import type { PaginatedResponse } from "@core/shared/api/pagination";
import { toast } from "@erp-digital-printing/ui/Toast";
import { downloadBlob } from "@presentation/shared/utils/download.utils";

export function useCustomerReceivablesList(params: CustomerReceivableParams) {
  const { getCustomerReceivablesUseCase } = useReceivableDI();

  return useQuery<PaginatedResponse<CustomerReceivableModel>>({
    queryKey: receivableKeys.list(params),
    queryFn: () => getCustomerReceivablesUseCase.execute(params),
    staleTime: 10_000,
  });
}

export function useSettledReceivablesList(params: SettledReceivableParams) {
  const { getSettledReceivablesUseCase } = useReceivableDI();

  return useQuery<PaginatedResponse<SettledInvoiceReceivableModel>>({
    queryKey: receivableKeys.settledList(params),
    queryFn: () => getSettledReceivablesUseCase.execute(params),
    staleTime: 10_000,
  });
}

export function useCustomerReceivableSummary() {
  const { getCustomerReceivableSummaryUseCase } = useReceivableDI();

  return useQuery<CustomerReceivableSummaryModel>({
    queryKey: receivableKeys.summary(),
    queryFn: () => getCustomerReceivableSummaryUseCase.execute(),
    staleTime: 10_000,
  });
}

export function usePayCustomerInvoice() {
  const { payCustomerInvoiceUseCase } = useReceivableDI();
  const queryClient = useQueryClient();

  return useMutation<
    { customer: CustomerReceivableModel; invoice: ReceivableInvoiceItemModel },
    Error,
    PayCustomerInvoiceInput
  >({
    mutationFn: (input) => payCustomerInvoiceUseCase.execute(input),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: receivableKeys.all });
      if (data.invoice.remainingAmount === 0) {
        toast.success(`Nota ${data.invoice.invoiceNumber} berhasil dilunasi dan masuk ke Riwayat Piutang!`);
      } else {
        toast.success(`Pembayaran cicilan untuk nota ${data.invoice.invoiceNumber} berhasil dicatat.`);
      }
    },
    onError: (error) => {
      toast.error(error.message || "Gagal memproses pembayaran nota piutang");
    },
  });
}

/** Export Excel piutang sesuai tab & filter yang sedang aktif, lalu langsung diunduh. */
export function useExportReceivables() {
  const { exportReceivablesUseCase } = useReceivableDI();

  return useMutation<void, Error, ExportReceivableParams>({
    mutationFn: async (params) => {
      const result = await exportReceivablesUseCase.execute(params);
      const prefix = params.tab === "HISTORY" ? "Piutang_Lunas" : "Piutang_Aktif";
      const range =
        params.startDate && params.endDate
          ? `_${params.startDate.replace(/-/g, "")}_${params.endDate.replace(/-/g, "")}`
          : "";
      downloadBlob(result.blob, result.filename || `${prefix}${range}.xlsx`);
    },
    onSuccess: (_data, params) => {
      toast.success(
        "Berhasil Export",
        params.tab === "HISTORY"
          ? "Riwayat piutang lunas berhasil diunduh."
          : "Rekap piutang aktif berhasil diunduh.",
      );
    },
    onError: (error) => {
      toast.error("Gagal Export", error.message || "Terjadi kesalahan saat mengekspor piutang.");
    },
  });
}
