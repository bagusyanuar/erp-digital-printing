import { Outlet, useMatches } from "react-router-dom";
import {
  AppLayout,
  AppLayoutContent,
  AppLayoutHeader,
} from "@erp-digital-printing/ui/Layout";
import { NavSidebar } from "@shell/components/NavSidebar";
import { ThemeSwitcher } from "@presentation/shared/theme/ThemeSwitcher";

interface RouteHandle {
  title?: string;
}

export const MainLayout = () => {
  const matches = useMatches();

  // Ambil title dari handle route terakhir yang memiliki title
  const currentMatch = [...matches]
    .reverse()
    .find((m) => (m.handle as RouteHandle | undefined)?.title);
  const title = (currentMatch?.handle as RouteHandle | undefined)?.title;

  return (
    <AppLayout sidebar={<NavSidebar />}>
      {title && (
        <AppLayoutHeader title={title}>
          <ThemeSwitcher />
        </AppLayoutHeader>
      )}
      <AppLayoutContent className={!title ? "p-0" : ""}>
        <Outlet />
      </AppLayoutContent>
    </AppLayout>
  );
};

export default MainLayout;
