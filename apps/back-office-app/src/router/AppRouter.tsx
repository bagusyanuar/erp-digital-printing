import { createBrowserRouter, RouterProvider, Outlet } from "react-router-dom";
import { authRoutes } from "./modules/auth.routes";
import { dashboardRoutes } from "./modules/dashboard.routes";
import { sharedRoutes } from "./modules/shared.routes";
import { categoryRoutes } from "./modules/category.routes";
import { userRoutes } from "./modules/user.routes";
import { productRoutes } from "./modules/product.routes";
import { attributeRoutes } from "./modules/attribute.routes";
import { customerRoutes } from "./modules/customer.routes";
import { resellerRoutes } from "./modules/reseller.routes";
import { supplierRoutes } from "./modules/supplier.routes";
import { jobEntryRoutes } from "./modules/job-entry.routes";
import { orderRoutes } from "./modules/order.routes";
import { invoiceRoutes } from "./modules/invoice.routes";
import { cashFlowRoutes } from "./modules/cash-flow.routes";
import { expenseCategoryRoutes } from "./modules/expense-category.routes";
import { expenseRoutes } from "./modules/expense.routes";
import { capitalInjectionRoutes } from "./modules/capital-injection.routes";
import { capitalWithdrawalRoutes } from "./modules/capital-withdrawal.routes";
import { fundTransferRoutes } from "./modules/fund-transfer.routes";
import { receivableRoutes } from "./modules/receivable.routes";
import { payableRoutes } from "./modules/payable.routes";
import { reportRoutes } from "./modules/report.routes";
import { dataRepairRoutes } from "./modules/data-repair.routes";
import { PageLoader } from "../components/PageLoader";
import MainLayout from "../layouts/MainLayout";

import { ProtectedRoute } from "@presentation/shared/guards/ProtectedRoute";
import { PublicRoute } from "@presentation/shared/guards/PublicRoute";
import { RoleGuard } from "@presentation/shared/guards/RoleGuard";

const Root = () => {
  return (
    <>
      <PageLoader />
      <Outlet />
    </>
  );
};

// Main Router Configuration merging all modules
const router = createBrowserRouter([
  {
    element: <Root />,
    children: [
      // Rute Publik (Hanya bisa diakses jika BELUM login)
      {
        element: <PublicRoute />,
        children: [...authRoutes],
      },
      // Rute Terproteksi (Hanya bisa diakses jika SUDAH login)
      {
        element: <ProtectedRoute />,
        children: [
          {
            element: <MainLayout />,
            children: [
              // 1. Rute Khusus Administrator & Designer (Tiket Pesanan)
              {
                element: <RoleGuard allowedRoles={["administrator", "designer"]} />,
                children: [...jobEntryRoutes],
              },

              // 2. Rute Administrator & Admin (Dashboard, Pesanan Baru, Invoice, Semua Keuangan, Biro, Semua Laporan, Master Produk)
              {
                element: <RoleGuard allowedRoles={["administrator", "admin"]} />,
                children: [
                  ...dashboardRoutes,
                  ...orderRoutes,
                  ...invoiceRoutes,
                  ...expenseRoutes,
                  ...capitalInjectionRoutes,
                  ...capitalWithdrawalRoutes,
                  ...fundTransferRoutes,
                  ...receivableRoutes,
                  ...payableRoutes,
                  ...cashFlowRoutes,
                  ...resellerRoutes,
                  ...reportRoutes,
                  ...productRoutes,
                ],
              },

              // Sementara: input ulang transaksi saat server mati (role data-repair)
              {
                element: <RoleGuard allowedRoles={["data-repair"]} />,
                children: [...dataRepairRoutes],
              },

              // 3. Rute Khusus Administrator (Master Kategori, Atribut, Pelanggan, Supplier, User)
              {
                element: <RoleGuard allowedRoles={["administrator"]} />,
                children: [
                  ...categoryRoutes,
                  ...expenseCategoryRoutes,
                  ...attributeRoutes,
                  ...customerRoutes,
                  ...supplierRoutes,
                  ...userRoutes,
                ],
              },
            ],
          },
        ],
      },
      // Rute Bersama (Bisa diakses siapa saja, misal 404)
      ...sharedRoutes,
    ],
  },
]);

export default function AppRouter() {
  return <RouterProvider router={router} />;
}
