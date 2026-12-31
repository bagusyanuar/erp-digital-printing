import type { ComponentType } from "react";
import { LuMonitor, LuMoon, LuSun } from "@erp-digital-printing/ui/icons";
import { useTheme } from "./useTheme";
import type { ThemePreference } from "./theme";

const OPTIONS: { value: ThemePreference; label: string; Icon: ComponentType<{ className?: string }> }[] = [
  { value: "light", label: "Terang", Icon: LuSun },
  { value: "dark", label: "Gelap", Icon: LuMoon },
  { value: "system", label: "Ikuti perangkat", Icon: LuMonitor },
];

interface ThemeSwitcherProps {
  className?: string;
}

/** Pilihan tema 3 tombol: Terang / Gelap / Ikuti perangkat. */
export const ThemeSwitcher = ({ className = "" }: ThemeSwitcherProps) => {
  const [preference, setPreference] = useTheme();

  return (
    <div
      role="radiogroup"
      aria-label="Tema tampilan"
      className={`inline-flex items-center gap-0.5 rounded-lg border border-border bg-muted p-0.5 ${className}`}
    >
      {OPTIONS.map(({ value, label, Icon }) => {
        const active = preference === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={label}
            title={label}
            onClick={() => setPreference(value)}
            className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
              active
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon className="h-4 w-4" />
          </button>
        );
      })}
    </div>
  );
};
