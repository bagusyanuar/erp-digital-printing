import React, { lazy, Suspense } from "react";
import { type RouteObject } from "react-router-dom";

// Sementara: input ulang transaksi saat server mati (role data-repair).
// Memakai halaman tiket pesanan dalam mode data-repair.
const lazyDataRepairPage = lazy(
  () => import("@presentation/job-entry/pages/DataRepairPage"),
);

export const dataRepairRoutes: RouteObject[] = [
  {
    path: "/data-repair",
    handle: { title: "Input Transaksi Server Mati" },
    element: (
      <Suspense
        fallback={
          <div className="h-full w-full flex items-center justify-center font-bold text-muted-foreground">
            Loading Data Repair...
          </div>
        }
      >
        {React.createElement(lazyDataRepairPage)}
      </Suspense>
    ),
  },
];
