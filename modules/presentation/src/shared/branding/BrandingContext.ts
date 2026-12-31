import { createContext } from "react";
import type { Branding } from "./branding";

export const BrandingContext = createContext<Branding | null>(null);
