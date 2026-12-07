import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEFAULT_TAX, FixedCost, Product, TaxSettings } from "./core/economics";
import { DEFAULT_DEMAND, DemandSettings } from "./core/demand";
import { DEFAULT_TARIFFS, Tariffs, normalizeTariffs } from "./core/tariffs";
import { CITIES, Location } from "./kaspi/client";
import type { SalesImport } from "./kaspi/merchant";

export type Tab = "products" | "market" | "report" | "settings";
export type Overlay = { kind: "product"; id: string } | { kind: "edit"; id: string } | null;

export interface Settings {
  tariffs: Tariffs;
  tax: TaxSettings;
  fixedCosts: FixedCost[];
  location: Location;
  useZone: boolean;
  demand: DemandSettings;
  targetMargin: number;
  /** Название вашего магазина на Kaspi — чтобы исключать себя из конкурентов */
  shopName: string;
  /** Токен Kaspi Merchant API (хранится только на телефоне) */
  merchantToken: string;
}

export const DEFAULT_SETTINGS: Settings = {
  tariffs: DEFAULT_TARIFFS,
  tax: DEFAULT_TAX,
  fixedCosts: [],
  location: CITIES[0],
  useZone: true,
  demand: DEFAULT_DEMAND,
  targetMargin: 20,
  shopName: "",
  merchantToken: "",
};

interface State {
  tab: Tab;
  overlay: Overlay;
  products: Product[];
  settings: Settings;
  sales: SalesImport | null;
  setTab: (t: Tab) => void;
  open: (o: Overlay) => void;
  upsertProduct: (p: Product) => void;
  removeProduct: (id: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  setSales: (s: SalesImport | null) => void;
  replaceAll: (data: { products: Product[]; settings: Settings }) => void;
}

export const useStore = create<State>()(
  persist(
    (set) => ({
      tab: "products",
      overlay: null,
      products: [],
      settings: DEFAULT_SETTINGS,
      sales: null,
      setTab: (tab) => set({ tab, overlay: null }),
      open: (overlay) => set({ overlay }),
      upsertProduct: (p) =>
        set((s) => {
          const i = s.products.findIndex((x) => x.id === p.id);
          const products = [...s.products];
          if (i >= 0) products[i] = p;
          else products.unshift(p);
          return { products };
        }),
      removeProduct: (id) => set((s) => ({ products: s.products.filter((p) => p.id !== id), overlay: null })),
      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      setSales: (sales) => set({ sales }),
      replaceAll: ({ products, settings }) =>
        set({ products, settings: mergeSettings(settings), overlay: null }),
    }),
    {
      name: "kaspi-analyzer-v1",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ products: s.products, settings: s.settings, sales: s.sales }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<State>;
        return {
          ...current,
          ...p,
          products: p.products ?? [],
          settings: mergeSettings(p.settings),
        };
      },
    },
  ),
);

export function mergeSettings(s?: Partial<Settings>): Settings {
  const merged = { ...DEFAULT_SETTINGS, ...(s ?? {}) };
  merged.tariffs = normalizeTariffs({ ...DEFAULT_TARIFFS, ...(s?.tariffs ?? {}) });
  merged.tax = { ...DEFAULT_TAX, ...(s?.tax ?? {}) };
  merged.demand = { ...DEFAULT_DEMAND, ...(s?.demand ?? {}) };
  return merged;
}
