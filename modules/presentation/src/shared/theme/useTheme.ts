import { useSyncExternalStore } from "react";
import {
  getThemePreference,
  setThemePreference,
  subscribeTheme,
  type ThemePreference,
} from "./theme";

export const useTheme = (): [ThemePreference, (preference: ThemePreference) => void] => {
  const preference = useSyncExternalStore(subscribeTheme, getThemePreference, () => "system" as const);
  return [preference, setThemePreference];
};
