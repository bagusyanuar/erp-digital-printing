import React, { useState, useEffect, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@erp-digital-printing/ui/Button";
import { TextField } from "@erp-digital-printing/ui/TextField";
import { DateTimePicker } from "@erp-digital-printing/ui/DateTimePicker";
import { Typography } from "@erp-digital-printing/ui/Typography";
import { HelperText } from "@erp-digital-printing/ui/HelperText";
import { Card, CardHeader, CardContent } from "@erp-digital-printing/ui/Card";
import {
  Combobox,
  ComboboxTrigger,
  ComboboxContent,
  ComboboxInput,
  ComboboxList,
  ComboboxItem,
  ComboboxEmpty,
} from "@erp-digital-printing/ui/Combobox";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@erp-digital-printing/ui/Table";

import {
  LuArrowLeft,
  LuPlus,
  LuTrash2,
  LuSend,
  LuBox,
  LuFileText,
  LuUser,
  LuChevronLeft,
  LuInfo,
  LuPencil,
  LuUserCheck,
  LuCheck,
  LuClock,
} from "@erp-digital-printing/ui/icons";

import { toast } from "@erp-digital-printing/ui/Toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useCategoryDI } from "@presentation/category/hooks/useCategoryDI";
import { categoryKeys } from "@infrastructure/category/keys";
import { useProductDI } from "@presentation/product/hooks/useProductDI";
import { productKeys } from "@infrastructure/product/keys";
import { useOrderDI } from "@presentation/order/hooks/useOrderDI";
import { useResellerDI } from "@presentation/reseller/hooks/useResellerDI";
import { resellerKeys } from "@infrastructure/reseller/keys";
import { useDebounce } from "../../shared/hooks/useDebounce";
import type {
  SaveDraftOrderInput,
  DataRepairOrderInput,
} from "@core/order/applications/inputs/order.input";
import type { OrderModel } from "@core/order/domains/models/order.model";
import type { AppError } from "@core/shared/errors/domain.error";

interface JobItem {
  id: string;
  product_variant_id: string;
  productName: string;
  dimension: string;
  qty: number;
  uom: string;
  production_notes: string;
  finishing_ids: string[];
  length_m?: number;
  width_m?: number;
  // Hanya dipakai mode data-repair (harga sesuai catatan owner)
  price_per_unit?: number;
}

interface CreateJobEntryPageProps {
  /** Sementara: input ulang transaksi saat server mati (role data-repair). */
  mode?: "data-repair";
}

// Periode server mati: transaksi data-repair hanya boleh 14-17 Des 2026 (WIB).
const DATA_REPAIR_MIN_DATE = new Date(2026, 11, 14, 0, 0);
const DATA_REPAIR_MAX_DATE = new Date(2026, 11, 17, 23, 59);

const PAYMENT_METHODS = [
  { value: "cash", label: "Cash" },
  { value: "transfer", label: "Transfer" },
  { value: "qris", label: "QRIS" },
];

const formatRupiah = (val: number): string =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(val);

// "YYYY-MM-DDTHH:mm" waktu lokal (WIB), format yang diterima backend.
const toLocalDateTimeString = (d: Date): string => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

// Sama dengan perhitungan backend: m2 = p x l x qty, m_lari = p x qty.
const itemCalcQty = (item: JobItem): number => {
  let q = item.qty;
  if (item.uom === "m2") q = (item.length_m || 0) * (item.width_m || 0) * item.qty;
  else if (item.uom === "m_lari") q = (item.length_m || 0) * item.qty;
  return Math.round(q * 10000) / 10000;
};

const itemSubtotal = (item: JobItem): number =>
  Math.round((item.price_per_unit || 0) * itemCalcQty(item) * 100) / 100;

const CreateJobEntryPage = ({ mode }: CreateJobEntryPageProps = {}) => {
  const isDataRepair = mode === "data-repair";
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = isDataRepair ? null : searchParams.get("edit");
  // Draf data-repair disimpan terpisah dari draf tiket desainer
  const storagePrefix = isDataRepair ? "data_repair_active" : "job_entry_active";

  // Fetch Categories, Products, and Order usecases from DI
  const { getCategoriesUseCase } = useCategoryDI();
  const { getProductsUseCase } = useProductDI();
  const {
    saveDraftOrderUseCase,
    getOrderByIdUseCase,
    updateOrderUseCase,
    createDataRepairOrderUseCase,
  } = useOrderDI();
  const { getResellersUseCase } = useResellerDI();

  const { data: categoryResponse } = useQuery({
    queryKey: categoryKeys.list({ limit: 100, page: 1 }),
    queryFn: () => getCategoriesUseCase.execute({ limit: 100, page: 1 }),
    staleTime: 30_000,
  });

  const { data: productResponse } = useQuery({
    queryKey: productKeys.list({ limit: 200, page: 1 }),
    queryFn: () => getProductsUseCase.execute({ limit: 200, page: 1 }),
    staleTime: 30_000,
  });

  // States untuk Right Column (Order Metadata & Cart)
  const [customerType, setCustomerType] = useState<"end_user" | "reseller">(
    "end_user",
  );
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [selectedResellerId, setSelectedResellerId] = useState("");
  const [resellerSearch, setResellerSearch] = useState("");
  const debouncedResellerSearch = useDebounce(resellerSearch, 300);

  const { data: resellerResponse, isFetching: isFetchingResellers } = useQuery({
    queryKey: resellerKeys.list({
      limit: 50,
      page: 1,
      search: debouncedResellerSearch.trim() || undefined,
    }),
    queryFn: () =>
      getResellersUseCase.execute({
        limit: 50,
        page: 1,
        search: debouncedResellerSearch.trim() || undefined,
      }),
    staleTime: 30_000,
  });

  const categories = useMemo(
    () => categoryResponse?.data ?? [],
    [categoryResponse],
  );
  const products = useMemo(
    () => productResponse?.data ?? [],
    [productResponse],
  );
  const resellers = useMemo(() => {
    const list = resellerResponse?.data ? [...resellerResponse.data] : [];
    if (
      selectedResellerId &&
      customerName &&
      !list.some((r) => r.id === selectedResellerId)
    ) {
      list.unshift({
        id: selectedResellerId,
        name: customerName,
        email: "",
        phone: customerPhone,
        address: "",
        creditLimit: 0,
        outstandingDebt: 0,
      });
    }
    return list;
  }, [resellerResponse, selectedResellerId, customerName, customerPhone]);

  // Query to fetch order details from backend if in edit mode
  const { data: orderDetail, isLoading: isLoadingOrder } = useQuery({
    queryKey: ["order", editId],
    queryFn: () => getOrderByIdUseCase.execute(editId!),
    enabled: !!editId,
    staleTime: 5000,
  });

  const [notes, setNotes] = useState(() => {
    if (editId) return "";
    return localStorage.getItem(`${storagePrefix}_notes`) || "";
  });
  const [deadline, setDeadline] = useState<Date | undefined>(undefined);
  const [cartItems, setCartItems] = useState<JobItem[]>(() => {
    if (editId) return [];
    const saved = localStorage.getItem(`${storagePrefix}_cart`);
    try {
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Load existing ticket details if we are in Edit Mode
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (orderDetail) {
      timer = setTimeout(() => {
        setCustomerType(orderDetail.reseller_id ? "reseller" : "end_user");
        setCustomerName(orderDetail.customer_name || "");
        setCustomerPhone(orderDetail.customer_phone || "");
        setSelectedResellerId(orderDetail.reseller_id || "");
        setNotes(orderDetail.notes || "");
        setDeadline(
          orderDetail.deadline ? new Date(orderDetail.deadline) : undefined,
        );

        const mappedItems = (orderDetail.order_items ?? []).map(
          (item): JobItem => {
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
              product_variant_id: item.product_variant_id,
              productName:
                item.variant_name &&
                item.variant_name.toLowerCase() !== "default"
                  ? `${item.product_name} (${item.variant_name})`
                  : item.product_name,
              dimension: dimensionText,
              qty: item.quantity,
              uom: item.uom,
              production_notes: item.production_notes || "",
              finishing_ids: [],
              length_m: item.length_m,
              width_m: item.uom === "m_lari" ? 1 : item.width_m,
            };
          },
        );
        setCartItems(mappedItems);

        toast.success(
          "Mode Ubah Tiket",
          `Memuat data transaksi ${orderDetail.job_number}`,
        );
      }, 0);
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [orderDetail]);

  // State Form Kiri (Technical Specification Builder)
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedProduct, setSelectedProduct] = useState("");
  const [selectedVariant, setSelectedVariant] = useState("");
  const [qty, setQty] = useState<number | "">(1);
  const [lengthM, setLengthM] = useState<string>("");
  const [widthM, setWidthM] = useState<string>("");
  const [productionNotes, setProductionNotes] = useState("");

  const [editingItemId, setEditingItemId] = useState<string | null>(null);

  // State khusus mode data-repair
  const [unitPrice, setUnitPrice] = useState<string>("");
  const [transactionDate, setTransactionDate] = useState<Date | undefined>(
    undefined,
  );
  const [payments, setPayments] = useState<{ method: string; amount: string }[]>(
    [{ method: "cash", amount: "" }],
  );

  // Edit Cart Item Helper
  const handleEditCartItem = (item: JobItem) => {
    setEditingItemId(item.id);

    // Find matching product
    const foundProduct = products.find((p) =>
      item.productName.startsWith(p.name),
    );
    if (foundProduct) {
      const foundCategory = categories.find(
        (c) => c.id === foundProduct.category_id,
      );
      if (foundCategory) {
        setSelectedCategory(foundCategory.name);
      }
      setSelectedProduct(foundProduct.name);

      // Extract variant
      if (foundProduct.variants && foundProduct.variants.length > 0) {
        const matchingVar = foundProduct.variants.find(
          (v) => v.id === item.product_variant_id,
        );
        const firstVar = foundProduct.variants[0];
        if (matchingVar) {
          setSelectedVariant(matchingVar.variant_name);
        } else if (
          foundProduct.variants.length === 1 &&
          firstVar &&
          firstVar.variant_name.toLowerCase() === "default"
        ) {
          setSelectedVariant(firstVar.variant_name);
        } else {
          setSelectedVariant("");
        }
      } else {
        setSelectedVariant("");
      }
    } else {
      setSelectedProduct(item.productName);
    }

    // Parse dimensions if meteran
    if (item.length_m !== undefined) {
      setLengthM(item.length_m.toString());
      if (item.uom === "m_lari") {
        setWidthM("1");
      } else if (item.width_m !== undefined) {
        setWidthM(item.width_m.toString());
      } else {
        setWidthM("");
      }
    } else {
      setLengthM("");
      setWidthM("");
    }

    setQty(item.qty);
    setProductionNotes(item.production_notes || "");
    setUnitPrice(
      item.price_per_unit !== undefined ? String(item.price_per_unit) : "",
    );
    toast.info("Ubah Item", `Sedang mengubah item: ${item.productName}`);
  };

  useEffect(() => {
    if (!editId) {
      localStorage.setItem(`${storagePrefix}_notes`, notes);
    }
  }, [notes, editId, storagePrefix]);

  useEffect(() => {
    localStorage.removeItem(`${storagePrefix}_deadline`);
  }, [storagePrefix]);

  useEffect(() => {
    if (!editId) {
      localStorage.setItem(`${storagePrefix}_cart`, JSON.stringify(cartItems));
    }
  }, [cartItems, editId, storagePrefix]);

  // Cascading Filter: Filter products based on selected category
  const filteredProducts = useMemo(() => {
    if (!selectedCategory) return [];
    const catObj = categories.find((c) => c.name === selectedCategory);
    if (!catObj) return [];
    return products.filter((p) => p.category_id === catObj.id);
  }, [selectedCategory, categories, products]);

  // Cascading Filter: Variants lists based on selected product (Fetched from product variants in DB)
  const productVariants = useMemo((): string[] => {
    if (!selectedProduct) return [];
    const foundProduct = products.find((p) => p.name === selectedProduct);
    if (foundProduct?.variants && foundProduct.variants.length > 0) {
      return foundProduct.variants.map((v) => v.variant_name);
    }
    return [];
  }, [selectedProduct, products]);

  // Get active product's UoM
  const activeProductUoM = useMemo(() => {
    if (!selectedProduct) return "";
    const found = products.find((p) => p.name === selectedProduct);
    return found?.uom || "pcs";
  }, [selectedProduct, products]);

  const isM2 = activeProductUoM === "m2";
  const isMLari = activeProductUoM === "m_lari";

  // Check if active product has only a single "Default" variant
  const isOnlyDefaultVariant = useMemo(() => {
    if (!selectedProduct) return false;
    if (productVariants.length === 0) return true;
    const firstVar = productVariants[0];
    return (
      productVariants.length === 1 &&
      !!firstVar &&
      firstVar.toLowerCase() === "default"
    );
  }, [selectedProduct, productVariants]);

  // Check if active product has multiple selectable variants
  const hasSelectableVariants = useMemo(() => {
    if (!selectedProduct) return false;
    const firstVar = productVariants[0];
    return (
      productVariants.length > 1 ||
      (productVariants.length === 1 &&
        !!firstVar &&
        firstVar.toLowerCase() !== "default")
    );
  }, [selectedProduct, productVariants]);

  // Determine if size inputs should be displayed (if UoM is m2 or m_lari)
  const showSizeFields = useMemo(() => {
    return isM2 || isMLari;
  }, [isM2, isMLari]);

  // Add Item to active cart
  const handleAddItemToCart = () => {
    if (!selectedProduct) {
      toast.error("Validasi Gagal", "Silakan pilih produk terlebih dahulu");
      return;
    }
    if (hasSelectableVariants && !selectedVariant) {
      toast.error(
        "Validasi Gagal",
        "Silakan pilih variasi produk terlebih dahulu",
      );
      return;
    }
    if (!qty || qty < 1) {
      toast.error("Validasi Gagal", "Quantity minimal harus 1");
      return;
    }
    const priceNum = unitPrice.trim() === "" ? NaN : Number(unitPrice);
    if (isDataRepair && (isNaN(priceNum) || priceNum < 0)) {
      toast.error(
        "Validasi Gagal",
        "Harga satuan wajib diisi sesuai catatan owner",
      );
      return;
    }
    if (isM2 && (!lengthM || !widthM)) {
      toast.error(
        "Validasi Gagal",
        "Panjang & Lebar wajib diisi untuk produk meter persegi (m²)",
      );
      return;
    }
    if (isMLari && !lengthM) {
      toast.error(
        "Validasi Gagal",
        "Panjang wajib diisi untuk produk meter lari",
      );
      return;
    }

    // Format dimension text based on UoM
    let dimensionText = "Pcs";
    if (isM2) {
      dimensionText = `${lengthM} x ${widthM} m (m²)`;
    } else if (isMLari) {
      dimensionText = `${lengthM} m (m_lari)`;
    } else if (activeProductUoM === "box") {
      dimensionText = "Box";
    } else if (activeProductUoM === "lembar") {
      dimensionText = "Lembar A3+";
    }

    // Find the correct product variant id
    const foundProduct = products.find((p) => p.name === selectedProduct);
    let variantId = "00000000-0000-0000-0000-000000000000";
    if (foundProduct) {
      if (selectedVariant && foundProduct.variants) {
        const matchVar = foundProduct.variants.find(
          (v) => v.variant_name === selectedVariant,
        );
        if (matchVar?.id) {
          variantId = matchVar.id;
        }
      } else if (foundProduct.variants?.[0]?.id) {
        variantId = foundProduct.variants[0].id;
      }
    }

    const lengthNum =
      showSizeFields && lengthM ? parseFloat(lengthM) : undefined;
    const widthNum = isMLari
      ? 1
      : isM2 && widthM
        ? parseFloat(widthM)
        : undefined;

    const variantLabel =
      selectedVariant && selectedVariant.toLowerCase() !== "default"
        ? ` (${selectedVariant})`
        : "";
    const fullProductName = `${selectedProduct}${variantLabel}`;

    if (editingItemId) {
      // Edit Mode: update the existing item in the cart
      setCartItems((prev) =>
        prev.map((item) =>
          item.id === editingItemId
            ? {
                ...item,
                product_variant_id: variantId,
                productName: fullProductName,
                dimension: dimensionText,
                qty,
                uom: activeProductUoM,
                production_notes: productionNotes,
                length_m: lengthNum,
                width_m: widthNum,
                price_per_unit: isDataRepair ? priceNum : item.price_per_unit,
              }
            : item,
        ),
      );
      setEditingItemId(null);
      toast.success(
        "Item Diperbarui",
        "Item cetakan berhasil diperbarui di keranjang.",
      );
    } else {
      // Create Mode: add a new item
      const newItem: JobItem = {
        id: `item-${Date.now()}-${Math.random()}`,
        product_variant_id: variantId,
        productName: fullProductName,
        dimension: dimensionText,
        qty,
        uom: activeProductUoM,
        production_notes: productionNotes,
        finishing_ids: [],
        length_m: lengthNum,
        width_m: widthNum,
        price_per_unit: isDataRepair ? priceNum : undefined,
      };
      setCartItems((prev) => [...prev, newItem]);
      toast.success(
        "Item Ditambahkan",
        "Item cetakan berhasil masuk ke draf keranjang desainer.",
      );
    }

    // Reset Form Kiri
    setSelectedCategory("");
    setSelectedProduct("");
    setSelectedVariant("");
    setQty(1);
    setLengthM("");
    setWidthM("");
    setProductionNotes("");
    setUnitPrice("");
  };

  // Remove Item from cart
  const handleRemoveCartItem = (id: string) => {
    setCartItems((prev) => prev.filter((item) => item.id !== id));
    toast.info("Item Dihapus", "Item cetakan dikeluarkan dari draf keranjang.");
  };

  // React Query Mutation to POST /orders/draft or PUT /orders/:id
  const saveDraftMutation = useMutation<void, AppError, SaveDraftOrderInput>({
    mutationFn: (payload: SaveDraftOrderInput) =>
      editId
        ? updateOrderUseCase.execute(editId, payload)
        : saveDraftOrderUseCase.execute(payload),
    onSuccess: () => {
      toast.success(
        "Tiket Berhasil Disimpan",
        editId
          ? "Tiket pesanan berhasil diperbarui."
          : "Tiket pesanan berhasil disimpan sebagai draft.",
      );

      // Clear active states
      setNotes("");
      setDeadline(undefined);
      setCartItems([]);
      localStorage.removeItem(`${storagePrefix}_notes`);
      localStorage.removeItem(`${storagePrefix}_deadline`);
      localStorage.removeItem(`${storagePrefix}_cart`);

      navigate("/ticket-order");
    },
    onError: (error: AppError) => {
      toast.error(
        "Gagal Menyimpan Tiket",
        error.message || "Terjadi kesalahan saat menyimpan draft.",
      );
    },
  });

  // Mode data-repair: total & pembayaran
  const cartTotal = useMemo(
    () =>
      Math.round(
        cartItems.reduce(
          (sum, item) => sum + (item.price_per_unit || 0) * itemCalcQty(item),
          0,
        ),
      ),
    [cartItems],
  );
  const paidTotal = payments.reduce((sum, p) => {
    const n = Number(p.amount);
    return sum + (p.amount.trim() !== "" && !isNaN(n) ? n : 0);
  }, 0);

  const dataRepairMutation = useMutation<
    OrderModel,
    AppError,
    DataRepairOrderInput
  >({
    mutationFn: (payload: DataRepairOrderInput) =>
      createDataRepairOrderUseCase.execute(payload),
    onSuccess: (order) => {
      toast.success(
        "Transaksi Tersimpan",
        `${order.job_number} / ${order.invoice_number ?? "-"} (${order.payment_status})`,
      );
      // Tanggal transaksi dipertahankan: entri berikutnya sering di hari yang sama
      setCartItems([]);
      setNotes("");
      setCustomerType("end_user");
      setCustomerName("");
      setCustomerPhone("");
      setSelectedResellerId("");
      setPayments([{ method: "cash", amount: "" }]);
      localStorage.removeItem(`${storagePrefix}_notes`);
      localStorage.removeItem(`${storagePrefix}_cart`);
    },
    onError: (error: AppError) => {
      toast.error(
        "Gagal Menyimpan Transaksi",
        error.message || "Terjadi kesalahan saat menyimpan transaksi.",
      );
    },
  });

  const submitDataRepair = () => {
    if (!transactionDate) {
      toast.error("Input Wajib", "Tanggal & jam transaksi wajib diisi!");
      return;
    }
    if (cartItems.some((item) => item.price_per_unit === undefined)) {
      toast.error(
        "Harga Belum Lengkap",
        "Semua item wajib punya harga satuan. Ubah item yang belum ada harganya.",
      );
      return;
    }
    const paymentRows = payments
      .filter((p) => p.amount.trim() !== "")
      .map((p) => ({ payment_method: p.method, amount_paid: Number(p.amount) }));
    if (paymentRows.some((p) => isNaN(p.amount_paid) || p.amount_paid < 0)) {
      toast.error("Nominal Tidak Valid", "Nominal pembayaran tidak valid.");
      return;
    }
    if (paidTotal > cartTotal) {
      toast.error(
        "Nominal Berlebih",
        `Total dibayar (${formatRupiah(paidTotal)}) melebihi total nota (${formatRupiah(cartTotal)}).`,
      );
      return;
    }
    const statusLabel =
      paidTotal >= cartTotal
        ? "LUNAS"
        : paidTotal > 0
          ? "BAYAR SEBAGIAN"
          : "BELUM BAYAR (PIUTANG)";
    if (
      !confirm(
        `Simpan transaksi data-repair?\n\nTanggal: ${transactionDate.toLocaleString("id-ID")}\nPelanggan: ${customerName.trim()}\nTotal: ${formatRupiah(cartTotal)}\nDibayar: ${formatRupiah(paidTotal)} (${statusLabel})`,
      )
    ) {
      return;
    }
    dataRepairMutation.mutate({
      transaction_date: toLocalDateTimeString(transactionDate),
      reseller_id:
        customerType === "reseller" && selectedResellerId
          ? selectedResellerId
          : null,
      customer_name: customerName.trim(),
      customer_phone: customerPhone.trim(),
      notes: notes.trim(),
      items: cartItems.map((item) => ({
        product_variant_id: item.product_variant_id,
        uom: item.uom,
        quantity: item.qty,
        design_file_url: "",
        production_notes: item.production_notes || "",
        finishing_ids: [],
        length_m: item.length_m,
        width_m: item.uom === "m_lari" ? 1 : item.width_m,
        price_per_unit: item.price_per_unit,
      })),
      payments: paymentRows.filter((p) => p.amount_paid > 0),
    });
  };

  // Submit job entry ticket to backend "Kasir" queue
  const handleSubmitTicket = () => {
    if (!customerName.trim()) {
      toast.error("Input Wajib", "Nama pelanggan wajib diisi atau dipilih!");
      return;
    }
    if (cartItems.length === 0) {
      toast.error(
        "Keranjang Kosong",
        "Draf keranjang belanja Anda masih kosong!",
      );
      return;
    }

    if (isDataRepair) {
      submitDataRepair();
      return;
    }

    const payload = {
      designer_id: "4f2411ec-ef69-476f-9549-85de0fa097ab", // Hardcoded Administrator UUID
      reseller_id:
        customerType === "reseller" && selectedResellerId
          ? selectedResellerId
          : null,
      customer_name: customerName.trim(),
      customer_phone: customerPhone.trim(),
      notes: notes.trim(),
      deadline: deadline ? deadline.toISOString() : null,
      items: cartItems.map((item) => ({
        product_variant_id: item.product_variant_id,
        uom: item.uom,
        quantity: item.qty,
        design_file_url: "", // Left empty as requested
        production_notes: item.production_notes || "",
        finishing_ids: [], // Left empty as requested
        length_m: item.length_m,
        width_m: item.uom === "m_lari" ? 1 : item.width_m,
      })),
    };

    saveDraftMutation.mutate(payload);
  };

  const handleCancel = () => {
    if (cartItems.length > 0 && !editId) {
      if (
        confirm(
          "Draf keranjang Anda tidak akan hilang (tersimpan otomatis). Apakah Anda yakin ingin kembali?",
        )
      ) {
        navigate("/ticket-order");
      }
    } else {
      navigate("/ticket-order");
    }
  };

  if (editId && isLoadingOrder) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="relative w-10 h-10">
            <div className="absolute inset-0 rounded-full border-4 border-primary/20" />
            <div className="absolute inset-0 rounded-full border-4 border-primary border-t-transparent animate-spin" />
          </div>
          <span className="text-sm font-bold text-foreground">
            Memuat data transaksi...
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 font-sans bg-background min-h-screen animate-in fade-in duration-500">
      {/* Header Navigation */}
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          size="icon"
          className="h-10 w-10 rounded-xl hover:bg-muted border-border/50 active:scale-95 transition-all"
          onClick={handleCancel}
          type="button"
        >
          <LuArrowLeft size={20} className="text-muted-foreground" />
        </Button>
        <div>
          <h1 className="text-2xl font-black tracking-tight text-foreground">
            {isDataRepair
              ? "Input Transaksi Saat Server Mati"
              : editId
                ? "Ubah Tiket Job Entry"
                : "Buat Tiket Job Entry Baru"}
          </h1>
          <p className="text-muted-foreground font-semibold text-xs mt-0.5">
            {isDataRepair
              ? "Data repair: input ulang transaksi 14-17 Des 2026 sesuai catatan owner. Nomor nota memakai JOB-R / INV-R."
              : editId
                ? "Ubah detail informasi pelanggan atau item cetakan aktif."
                : "Desainer: Input parameter teknis & file cetak pelanggan (harga diproses kasir)."}
          </p>
        </div>
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* KOLOM KIRI: Form Input Spesifikasi Item (width: 6/12) */}
        <div className="lg:col-span-6 space-y-6">
          <Card className="rounded-2xl border-border/50 shadow-sm overflow-hidden bg-card">
            <CardHeader className="border-b border-border/30 p-5 bg-card">
              <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                <LuBox className="text-primary" size={20} />
                Spesifikasi Item Cetakan
              </h2>
              <p className="text-[11px] text-muted-foreground font-medium">
                Pilih kategori dan jenis bahan secara berjenjang, lalu tentukan
                dimensi dan finishing teknis.
              </p>
            </CardHeader>
            <CardContent className="p-6 space-y-5">
              {/* Cascade 1: Kategori */}
              <div className="space-y-1.5">
                <Typography
                  variant="small"
                  weight="bold"
                  className="text-xs text-foreground/80"
                >
                  Kategori Produk <span className="text-rose-500">*</span>
                </Typography>
                <Combobox
                  value={selectedCategory}
                  onValueChange={(val) => {
                    setSelectedCategory(val);
                    setSelectedProduct("");
                    setSelectedVariant("");
                  }}
                >
                  <ComboboxTrigger className="font-semibold">
                    <span>{selectedCategory || "-- Pilih Kategori --"}</span>
                  </ComboboxTrigger>
                  <ComboboxContent
                    align="start"
                    className="w-[var(--radix-popover-trigger-width)]"
                  >
                    <ComboboxInput placeholder="Cari kategori..." />
                    <ComboboxEmpty>Kategori tidak ditemukan.</ComboboxEmpty>
                    <ComboboxList>
                      {categories.map((cat) => (
                        <ComboboxItem key={cat.id} value={cat.name}>
                          {cat.name}
                        </ComboboxItem>
                      ))}
                    </ComboboxList>
                  </ComboboxContent>
                </Combobox>
              </div>

              {/* Cascade 2: Produk (hanya aktif jika kategori terpilih) */}
              <div className="space-y-1.5">
                <Typography
                  variant="small"
                  weight="bold"
                  className="text-xs text-foreground/80"
                >
                  Produk / Bahan <span className="text-rose-500">*</span>
                </Typography>
                <Combobox
                  value={selectedProduct}
                  onValueChange={(val) => {
                    setSelectedProduct(val);
                    const found = products.find((p) => p.name === val);
                    const firstVar = found?.variants?.[0];
                    if (
                      found?.variants &&
                      found.variants.length === 1 &&
                      firstVar &&
                      firstVar.variant_name.toLowerCase() === "default"
                    ) {
                      setSelectedVariant(firstVar.variant_name);
                    } else {
                      setSelectedVariant("");
                    }
                  }}
                >
                  <ComboboxTrigger
                    className="font-semibold"
                    disabled={!selectedCategory}
                  >
                    <span>{selectedProduct || "-- Pilih Produk/Bahan --"}</span>
                  </ComboboxTrigger>
                  <ComboboxContent
                    align="start"
                    className="w-[var(--radix-popover-trigger-width)]"
                  >
                    <ComboboxInput placeholder="Cari produk..." />
                    <ComboboxEmpty>Produk tidak ditemukan.</ComboboxEmpty>
                    <ComboboxList>
                      {filteredProducts.map((p) => (
                        <ComboboxItem key={p.id} value={p.name}>
                          {p.name}
                        </ComboboxItem>
                      ))}
                    </ComboboxList>
                  </ComboboxContent>
                </Combobox>
              </div>

              {/* Cascade 3: Varian */}
              {selectedProduct && isOnlyDefaultVariant ? (
                <div className="p-3 rounded-xl bg-muted/40 border border-border/60 flex items-center justify-between text-xs animate-in fade-in-50 duration-200">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <LuCheck className="text-emerald-500 shrink-0" size={16} />
                    <span className="font-medium text-foreground/80">
                      Variasi:{" "}
                      <strong className="text-foreground">
                        Standar (Tanpa Variasi)
                      </strong>
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-muted-foreground/70 bg-background/80 px-2 py-0.5 rounded-md border border-border/50">
                    Otomatis Default
                  </span>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Typography
                    variant="small"
                    weight="bold"
                    className="text-xs text-foreground/80"
                  >
                    Variasi Produk{" "}
                    <span className="text-xs text-muted-foreground font-normal">
                      {hasSelectableVariants ? "(Wajib Dipilih)" : "(Opsional)"}
                    </span>
                  </Typography>
                  <Combobox
                    value={selectedVariant}
                    onValueChange={setSelectedVariant}
                  >
                    <ComboboxTrigger
                      className="font-semibold"
                      disabled={!selectedProduct || productVariants.length === 0}
                    >
                      <span>
                        {selectedVariant ||
                          (!selectedProduct
                            ? "-- Pilih Varian --"
                            : productVariants.length > 0
                              ? "-- Pilih Varian --"
                              : "-- Tidak Ada Variasi --")}
                      </span>
                    </ComboboxTrigger>
                    <ComboboxContent
                      align="start"
                      className="w-[var(--radix-popover-trigger-width)]"
                    >
                      <ComboboxInput placeholder="Cari varian..." />
                      <ComboboxEmpty>Varian tidak ditemukan.</ComboboxEmpty>
                      <ComboboxList>
                        {productVariants.map((v) => (
                          <ComboboxItem key={v} value={v}>
                            {v}
                          </ComboboxItem>
                        ))}
                      </ComboboxList>
                    </ComboboxContent>
                  </Combobox>
                </div>
              )}

              {/* Catatan Produksi / Deskripsi Item Input */}
              <div className="space-y-1.5">
                <Typography
                  variant="small"
                  weight="bold"
                  className="text-xs text-foreground/80"
                >
                  Deskripsi{" "}
                  <span className="text-xs text-muted-foreground font-normal">
                    (Instruksi Khusus Operator)
                  </span>
                </Typography>
                <TextField
                  placeholder="-"
                  value={productionNotes}
                  onChange={(e) => setProductionNotes(e.target.value)}
                  className="h-10 font-semibold"
                />
              </div>

              {/* Dynamic Size Inputs (Panjang x Lebar) */}
              {showSizeFields && (
                <div
                  className={`p-4 rounded-2xl bg-primary/5 border border-primary/10 animate-in slide-in-from-top-3 duration-300 ${isM2 ? "grid grid-cols-2 gap-4" : "space-y-3"}`}
                >
                  <div className="space-y-1.5">
                    <Typography
                      variant="small"
                      weight="bold"
                      className="text-xs text-primary"
                    >
                      Panjang (m) <span className="text-rose-500">*</span>
                    </Typography>
                    <TextField
                      type="number"
                      step="0.01"
                      placeholder="Contoh: 3.0"
                      value={lengthM}
                      onChange={(e) => setLengthM(e.target.value)}
                      className="h-10 bg-card border-primary/20 focus:bg-background font-semibold"
                    />
                  </div>
                  {isM2 && (
                    <div className="space-y-1.5">
                      <Typography
                        variant="small"
                        weight="bold"
                        className="text-xs text-primary"
                      >
                        Lebar (m) <span className="text-rose-500">*</span>
                      </Typography>
                      <TextField
                        type="number"
                        step="0.01"
                        placeholder="Contoh: 1.0"
                        value={widthM}
                        onChange={(e) => setWidthM(e.target.value)}
                        className="h-10 bg-card border-primary/20 focus:bg-background font-semibold"
                      />
                    </div>
                  )}
                  <HelperText
                    className={`text-[10px] text-primary/70 font-semibold flex items-center gap-1 ${isM2 ? "col-span-2" : ""}`}
                  >
                    <LuInfo size={12} className="shrink-0" />
                    {isMLari ? (
                      <span>
                        UoM: <strong>Meter Lari (m_lari)</strong>. Cukup masukkan{" "}
                        <strong>Panjang</strong> (Lebar otomatis di-set 1 m
                        untuk perhitungan).
                      </span>
                    ) : (
                      <span>
                        UoM: <strong>Meter Persegi (m²)</strong>. Silakan
                        masukkan spesifikasi Panjang dan Lebar riil.
                      </span>
                    )}
                  </HelperText>
                </div>
              )}

              {/* Qty Input */}
              <div className="space-y-1.5 max-w-[200px]">
                <Typography
                  variant="small"
                  weight="bold"
                  className="text-xs text-foreground/80"
                >
                  Quantity <span className="text-rose-500">*</span>
                </Typography>
                <TextField
                  type="number"
                  min={1}
                  value={qty}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === "") {
                      setQty("");
                    } else {
                      const parsed = parseInt(val, 10);
                      setQty(isNaN(parsed) ? "" : parsed);
                    }
                  }}
                  onBlur={() => {
                    if (qty === "" || qty < 1) {
                      setQty(1);
                    }
                  }}
                  className="h-10"
                />
              </div>

              {/* Harga Satuan (khusus data-repair) */}
              {isDataRepair && (
                <div className="space-y-1.5 max-w-[260px]">
                  <Typography
                    variant="small"
                    weight="bold"
                    className="text-xs text-foreground/80"
                  >
                    Harga Satuan (Rp) <span className="text-rose-500">*</span>{" "}
                    <span className="text-[10px] text-muted-foreground font-normal">
                      {isM2 ? "(per m²)" : isMLari ? "(per meter)" : "(per item)"}
                    </span>
                  </Typography>
                  <TextField
                    type="number"
                    min={0}
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(e.target.value)}
                    placeholder="Sesuai catatan owner"
                    className="h-10"
                  />
                </div>
              )}

              {/* Button Tambah/Perbarui ke Keranjang */}
              {editingItemId ? (
                <div className="flex gap-3 mt-2 animate-in fade-in duration-300">
                  <Button
                    onClick={handleAddItemToCart}
                    disabled={!selectedProduct || !qty || qty < 1}
                    className="flex-1 h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-md shadow-emerald-600/10 flex items-center justify-center gap-2 active:scale-95 transition-all"
                  >
                    <LuPencil size={16} />
                    Perbarui Item di Keranjang
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setEditingItemId(null);
                      setSelectedCategory("");
                      setSelectedProduct("");
                      setSelectedVariant("");
                      setQty(1);
                      setLengthM("");
                      setWidthM("");
                      toast.info(
                        "Ubah Dibatalkan",
                        "Perubahan item dibatalkan.",
                      );
                    }}
                    className="h-11 px-4 rounded-xl border-border/50 hover:bg-muted/50 font-bold active:scale-95 transition-all"
                  >
                    Batal
                  </Button>
                </div>
              ) : (
                <Button
                  onClick={handleAddItemToCart}
                  disabled={!selectedProduct || !qty || qty < 1}
                  className="w-full h-11 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-md shadow-primary/10 flex items-center justify-center gap-2 active:scale-95 transition-all mt-2"
                >
                  <LuPlus size={16} />
                  Masukkan ke Keranjang Draf
                </Button>
              )}
            </CardContent>
          </Card>
        </div>

        {/* KOLOM KANAN: Draf Keranjang & Metadata Transaksi (width: 6/12) */}
        <div className="lg:col-span-6 space-y-6">
          <Card className="rounded-2xl border-border/50 shadow-sm overflow-hidden bg-card">
            <CardHeader className="border-b border-border/30 p-5 bg-card">
              <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                <LuFileText className="text-primary" size={20} />
                Detail Transaksi & Keranjang
              </h2>
              <p className="text-[11px] text-muted-foreground font-medium">
                Masukkan memo transaksi untuk identifikasi kasir dan tinjau
                seluruh item cetakan aktif.
              </p>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              {/* Tanggal & Jam Transaksi (khusus data-repair) */}
              {isDataRepair && (
                <div className="space-y-1.5 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20">
                  <Typography
                    variant="small"
                    weight="bold"
                    className="text-xs text-amber-700 dark:text-amber-400 flex items-center gap-1.5"
                  >
                    <LuClock size={14} />
                    Tanggal & Jam Transaksi Asli{" "}
                    <span className="text-rose-500">*</span>
                    <span className="text-[10px] font-normal">
                      (14-17 Des 2026, jam boleh perkiraan)
                    </span>
                  </Typography>
                  <DateTimePicker
                    value={transactionDate}
                    onChange={setTransactionDate}
                    placeholder="Pilih tanggal & jam transaksi..."
                    minDate={DATA_REPAIR_MIN_DATE}
                    maxDate={DATA_REPAIR_MAX_DATE}
                    isClearable
                  />
                </div>
              )}

              {/* Tipe Pelanggan (Chips) */}
              <div className="space-y-2">
                <Typography
                  variant="small"
                  weight="bold"
                  className="text-xs text-foreground/80 flex items-center gap-1.5"
                >
                  <LuUser size={14} className="text-primary/70" />
                  Tipe Pelanggan <span className="text-rose-500">*</span>
                </Typography>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCustomerType("end_user");
                      setCustomerName("");
                      setCustomerPhone("");
                      setSelectedResellerId("");
                    }}
                    className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-all border active:scale-95 ${
                      customerType === "end_user"
                        ? "bg-primary text-primary-foreground border-primary shadow-sm"
                        : "bg-background text-muted-foreground border-border hover:bg-muted/30"
                    }`}
                  >
                    <LuUser size={14} />
                    <span>R</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomerType("reseller");
                      setCustomerName("");
                      setCustomerPhone("");
                      setSelectedResellerId("");
                    }}
                    className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-all border active:scale-95 ${
                      customerType === "reseller"
                        ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                        : "bg-background text-muted-foreground border-border hover:bg-muted/30"
                    }`}
                  >
                    <LuUserCheck size={14} />
                    <span>B</span>
                  </button>
                </div>
              </div>

              {/* Input Dinamis berdasarkan Tipe Pelanggan */}
              {customerType === "end_user" ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-muted/20 border border-border/40 animate-in fade-in duration-300">
                  <div className="space-y-1.5">
                    <Typography
                      variant="small"
                      weight="bold"
                      className="text-xs text-foreground/80"
                    >
                      Nama Customer <span className="text-rose-500">*</span>
                    </Typography>
                    <TextField
                      placeholder="Contoh: Budi Santoso"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="h-10 font-semibold"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Typography
                      variant="small"
                      weight="bold"
                      className="text-xs text-foreground/80"
                    >
                      No. Telepon
                    </Typography>
                    <TextField
                      placeholder="Contoh: 0812xxxx"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="h-10 font-semibold"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-primary/5 border border-primary/10 animate-in fade-in duration-300">
                  <div className="space-y-1.5">
                    <Typography
                      variant="small"
                      weight="bold"
                      className="text-xs text-primary"
                    >
                      Pilih Reseller <span className="text-rose-500">*</span>
                    </Typography>
                    <Combobox
                      value={selectedResellerId}
                      onValueChange={(resellerId) => {
                        setSelectedResellerId(resellerId);
                        const selected = resellers.find(
                          (r) => r.id === resellerId,
                        );
                        if (selected) {
                          setCustomerName(selected.name);
                          setCustomerPhone(selected.phone);
                        } else {
                          setCustomerName("");
                          setCustomerPhone("");
                        }
                      }}
                      manualFilter
                      isLoading={isFetchingResellers}
                      onSearchChange={setResellerSearch}
                    >
                      <ComboboxTrigger className="font-semibold">
                        <span>
                          {resellers.find((r) => r.id === selectedResellerId)
                            ?.name ||
                            (selectedResellerId
                              ? customerName
                              : "-- Pilih Reseller --")}
                        </span>
                      </ComboboxTrigger>
                      <ComboboxContent
                        align="start"
                        className="w-[var(--radix-popover-trigger-width)]"
                      >
                        <ComboboxInput placeholder="Cari nama atau telepon reseller..." />
                        <ComboboxEmpty>Reseller tidak ditemukan.</ComboboxEmpty>
                        <ComboboxList>
                          {resellers.map((reseller) => (
                            <ComboboxItem
                              key={reseller.id}
                              value={reseller.id}
                              keywords={[reseller.name, reseller.phone]}
                            >
                              <div className="flex flex-col text-left py-0.5">
                                <span className="font-medium text-foreground">
                                  {reseller.name}
                                </span>
                                {reseller.phone && (
                                  <span className="text-[10px] text-muted-foreground font-normal">
                                    {reseller.phone}
                                  </span>
                                )}
                              </div>
                            </ComboboxItem>
                          ))}
                        </ComboboxList>
                      </ComboboxContent>
                    </Combobox>
                  </div>
                  <div className="space-y-1.5">
                    <Typography
                      variant="small"
                      weight="bold"
                      className="text-xs text-primary"
                    >
                      No. Telepon Reseller
                    </Typography>
                    <TextField
                      value={customerPhone}
                      disabled
                      placeholder="Pilih reseller terlebih dahulu"
                      className="h-10 bg-muted/50 border-primary/10 font-semibold text-muted-foreground cursor-not-allowed"
                    />
                  </div>
                </div>
              )}

              {/* Batas Waktu / Deadline */}
              {!isDataRepair && (
              <div className="space-y-1.5">
                <Typography
                  variant="small"
                  weight="bold"
                  className="text-xs text-foreground/80 flex items-center gap-1.5"
                >
                  <LuClock size={14} className="text-primary/70" />
                  Deadline
                  <span className="text-[10px] text-muted-foreground font-normal">
                    (Target Selesai)
                  </span>
                </Typography>
                <DateTimePicker
                  value={deadline}
                  onChange={setDeadline}
                  placeholder="Pilih tanggal & waktu deadline..."
                  isClearable
                />
              </div>
              )}

              {/* Memo/Catatan Umum */}
              <div className="space-y-1.5">
                <Typography
                  variant="small"
                  weight="bold"
                  className="text-xs text-foreground/80 flex items-center gap-1.5"
                >
                  <LuFileText size={14} className="text-primary/70" />
                  Memo Transaksi <span className="text-rose-500">*</span>{" "}
                  <span className="text-[10px] text-muted-foreground font-normal">
                    (Identifikasi Nota)
                  </span>
                </Typography>
                <TextField
                  placeholder="-"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="h-10 font-semibold"
                />
              </div>

              {/* Cart List Review (Table) */}
              <div className="space-y-3 pt-3 border-t border-border/30">
                <Typography
                  variant="small"
                  weight="bold"
                  className="text-xs text-muted-foreground uppercase tracking-wider block"
                >
                  Daftar Cetakan Ritel ({cartItems.length} Item)
                </Typography>

                <div className="border border-border/40 rounded-2xl overflow-hidden bg-card">
                  <div className="overflow-x-auto w-full">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-10 text-center font-bold text-xs py-2 bg-muted/30">
                            No
                          </TableHead>
                          <TableHead className="font-bold text-xs py-2 bg-muted/30">
                            Detail Cetakan & Finishing
                          </TableHead>
                          <TableHead className="font-bold text-xs py-2 bg-muted/30">
                            Ukuran
                          </TableHead>
                          <TableHead className="w-12 font-bold text-xs py-2 bg-muted/30 text-center">
                            Qty
                          </TableHead>
                          {isDataRepair && (
                            <TableHead className="font-bold text-xs py-2 bg-muted/30 text-right">
                              Harga
                            </TableHead>
                          )}
                          <TableHead className="w-10 text-center font-bold text-xs py-2 bg-muted/30">
                            Aksi
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {cartItems.length > 0 ? (
                          cartItems.map((item, idx) => (
                            <TableRow
                              key={item.id}
                              className="hover:bg-muted/10 transition-colors"
                            >
                              {/* 1. Sequential Index */}
                              <TableCell className="text-center font-bold text-xs text-muted-foreground py-2.5">
                                {idx + 1}
                              </TableCell>

                              {/* 2. Product name & technical specifications */}
                              <TableCell className="py-2.5 min-w-[150px]">
                                <div className="space-y-1">
                                  <span className="text-xs font-black text-foreground block leading-tight">
                                    {item.productName}
                                  </span>
                                  {item.production_notes &&
                                    item.production_notes !== "-" &&
                                    item.production_notes !== "" && (
                                      <span className="text-[10px] text-rose-600 dark:text-rose-400 font-bold bg-rose-50 dark:bg-rose-950/30 px-2 py-0.5 rounded border border-rose-100 dark:border-rose-900/30 inline-block">
                                        Catatan: {item.production_notes}
                                      </span>
                                    )}
                                </div>
                              </TableCell>

                              {/* 3. Dimension */}
                              <TableCell className="text-xs font-semibold text-foreground/80 py-2.5">
                                {item.dimension}
                              </TableCell>

                              {/* 4. Quantity */}
                              <TableCell className="text-center font-black text-xs text-foreground py-2.5">
                                {item.qty}
                              </TableCell>

                              {isDataRepair && (
                                <TableCell className="text-right text-xs py-2.5 whitespace-nowrap">
                                  {item.price_per_unit === undefined ? (
                                    <span className="font-bold text-rose-500">
                                      Belum ada harga
                                    </span>
                                  ) : (
                                    <div className="space-y-0.5">
                                      <span className="font-black text-foreground block">
                                        {formatRupiah(itemSubtotal(item))}
                                      </span>
                                      <span className="text-[10px] text-muted-foreground">
                                        @ {formatRupiah(item.price_per_unit)}
                                      </span>
                                    </div>
                                  )}
                                </TableCell>
                              )}

                              {/* 5. Action Edit & Delete */}
                              <TableCell className="py-2.5">
                                <div className="flex items-center justify-center gap-1.5">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleEditCartItem(item)}
                                    className="h-7 w-7 rounded-lg text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/20 active:scale-90 transition-all flex items-center justify-center"
                                    title="Ubah Item"
                                  >
                                    <LuPencil size={13} />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() =>
                                      handleRemoveCartItem(item.id)
                                    }
                                    className="h-7 w-7 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 active:scale-90 transition-all flex items-center justify-center"
                                    title="Hapus Item"
                                  >
                                    <LuTrash2 size={13} />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell
                              colSpan={isDataRepair ? 6 : 5}
                              className="h-24 text-center text-muted-foreground font-semibold italic text-xs py-6"
                            >
                              <LuFileText
                                className="mx-auto text-muted-foreground/60 mb-1.5"
                                size={22}
                              />
                              Belum ada item ditambahkan ke draf.
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </div>

              {/* Pembayaran (khusus data-repair) */}
              {isDataRepair && (
                <div className="space-y-3 pt-3 border-t border-border/30">
                  <div className="flex items-center justify-between">
                    <Typography
                      variant="small"
                      weight="bold"
                      className="text-xs text-muted-foreground uppercase tracking-wider"
                    >
                      Total Nota
                    </Typography>
                    <span className="text-lg font-black text-foreground">
                      {formatRupiah(cartTotal)}
                    </span>
                  </div>

                  <Typography
                    variant="small"
                    weight="bold"
                    className="text-xs text-muted-foreground uppercase tracking-wider block"
                  >
                    Pembayaran (kosongkan bila belum bayar / piutang)
                  </Typography>
                  {payments.map((p, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <select
                        value={p.method}
                        onChange={(e) =>
                          setPayments((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, method: e.target.value } : row,
                            ),
                          )
                        }
                        className="h-10 rounded-md border border-border bg-card px-3 text-sm font-semibold"
                      >
                        {PAYMENT_METHODS.map((m) => (
                          <option key={m.value} value={m.value}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                      <TextField
                        type="number"
                        min={0}
                        value={p.amount}
                        onChange={(e) =>
                          setPayments((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, amount: e.target.value } : row,
                            ),
                          )
                        }
                        placeholder="Nominal (Rp)"
                        className="h-10 flex-1"
                      />
                      {payments.length > 1 && (
                        <Button
                          variant="ghost"
                          size="icon"
                          type="button"
                          onClick={() =>
                            setPayments((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="h-9 w-9 rounded-lg text-rose-500"
                          title="Hapus pembayaran"
                        >
                          <LuTrash2 size={14} />
                        </Button>
                      )}
                    </div>
                  ))}
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      type="button"
                      onClick={() =>
                        setPayments((prev) => {
                          const others = prev
                            .slice(1)
                            .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
                          const first = prev[0] ?? { method: "cash", amount: "" };
                          return [
                            { ...first, amount: String(Math.max(cartTotal - others, 0)) },
                            ...prev.slice(1),
                          ];
                        })
                      }
                      className="h-9 rounded-lg text-xs font-bold"
                    >
                      <LuCheck size={14} className="mr-1" />
                      Isi Lunas
                    </Button>
                    {payments.length < PAYMENT_METHODS.length && (
                      <Button
                        variant="outline"
                        type="button"
                        onClick={() =>
                          setPayments((prev) => [
                            ...prev,
                            {
                              method:
                                PAYMENT_METHODS.find(
                                  (m) => !prev.some((r) => r.method === m.value),
                                )?.value ?? "cash",
                              amount: "",
                            },
                          ])
                        }
                        className="h-9 rounded-lg text-xs font-bold"
                      >
                        <LuPlus size={14} className="mr-1" />
                        Split Metode
                      </Button>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-muted-foreground">Dibayar</span>
                    <span
                      className={
                        paidTotal > cartTotal
                          ? "text-rose-600"
                          : paidTotal === cartTotal && cartTotal > 0
                            ? "text-emerald-600"
                            : "text-amber-600"
                      }
                    >
                      {formatRupiah(paidTotal)}{" "}
                      {paidTotal > cartTotal
                        ? "(melebihi total)"
                        : paidTotal === cartTotal && cartTotal > 0
                          ? "(lunas)"
                          : paidTotal > 0
                            ? `(sisa ${formatRupiah(cartTotal - paidTotal)})`
                            : "(piutang)"}
                    </span>
                  </div>
                </div>
              )}

              {/* STRICT ALERT: NO PRICE INCLUDED */}
              {!isDataRepair && (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-700 dark:text-amber-400 font-semibold leading-relaxed flex items-start gap-2">
                <LuInfo size={16} className="mt-0.5 flex-shrink-0" />
                <span>
                  <strong>PEMBERITAHUAN</strong>: Halaman ini mematuhi regulasi{" "}
                  <em>Strict separation of duties</em>. Informasi harga tidak
                  ditampilkan di monitor desainer.
                </span>
              </div>
              )}

              {/* Footer Actions */}
              <div className="flex items-center gap-3 pt-3 border-t border-border/30">
                <Button
                  variant="outline"
                  onClick={handleCancel}
                  className="flex-1 h-11 rounded-xl font-bold"
                  type="button"
                >
                  <LuChevronLeft size={16} className="mr-1" />
                  Kembali
                </Button>
                <Button
                  onClick={handleSubmitTicket}
                  disabled={
                    !customerName.trim() ||
                    cartItems.length === 0 ||
                    saveDraftMutation.isPending ||
                    dataRepairMutation.isPending
                  }
                  className="flex-1 h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-lg shadow-emerald-600/10 flex items-center justify-center gap-1.5 active:scale-95 transition-all disabled:opacity-50"
                >
                  {saveDraftMutation.isPending || dataRepairMutation.isPending ? (
                    <>
                      <div className="w-4 h-4 rounded-full border-2 border-white/20 border-t-white animate-spin" />
                      <span>Mengirim...</span>
                    </>
                  ) : (
                    <>
                      <LuSend size={16} />
                      <span>{isDataRepair ? "Simpan Transaksi" : "Simpan Tiket"}</span>
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default CreateJobEntryPage;
