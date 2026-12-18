"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  ADD_ONS,
  BATTERY_OPTIONS,
  BIKES,
  FRAME_COLORS,
  getBuildPrice,
  type AddOnId,
  type BuildConfig,
} from "@/data/bikes";

/* -------------------------------------------------------------------------- */
/*                                   Types                                    */
/* -------------------------------------------------------------------------- */

export interface ReservationItem extends BuildConfig {
  /** Deterministic key derived from the build, so identical builds merge. */
  id: string;
  quantity: number;
  /** Unit price in whole euros (always recomputed from the catalogue). */
  unitPrice: number;
}

export interface ReservationContextValue {
  items: readonly ReservationItem[];
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (build: BuildConfig, quantity?: number) => void;
  updateQuantity: (id: string, quantity: number) => void;
  removeItem: (id: string) => void;
  clearItems: () => void;
  /** Sum of `unitPrice × quantity` in whole euros. */
  totalPrice: number;
  /** Sum of quantities. */
  itemCount: number;
}

export const MAX_QUANTITY_PER_ITEM = 5;
const STORAGE_KEY = "velo-noir:reservation:v1";

/* -------------------------------------------------------------------------- */
/*                                  Helpers                                   */
/* -------------------------------------------------------------------------- */

const ADD_ON_ORDER = ADD_ONS.map((a) => a.id);

function normalizeAddOns(ids: readonly AddOnId[]): AddOnId[] {
  const unique = new Set(ids);
  return ADD_ON_ORDER.filter((id) => unique.has(id));
}

export function getBuildKey(build: BuildConfig): string {
  return [build.bikeId, build.colorId, build.batteryId, ...normalizeAddOns(build.addOnIds)].join("|");
}

function clampQuantity(quantity: number): number {
  if (!Number.isFinite(quantity)) return 1;
  return Math.min(MAX_QUANTITY_PER_ITEM, Math.max(1, Math.round(quantity)));
}

function createItem(build: BuildConfig, quantity: number): ReservationItem {
  const normalized: BuildConfig = {
    bikeId: build.bikeId,
    colorId: build.colorId,
    batteryId: build.batteryId,
    addOnIds: normalizeAddOns(build.addOnIds),
  };
  return {
    ...normalized,
    id: getBuildKey(normalized),
    quantity: clampQuantity(quantity),
    unitPrice: getBuildPrice(normalized),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** Validates untrusted persisted data against the live catalogue. */
function parseStoredItems(raw: string | null): ReservationItem[] {
  if (!raw) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];

  const merged = new Map<string, ReservationItem>();
  for (const entry of data) {
    if (!isRecord(entry)) continue;
    const { bikeId, colorId, batteryId, addOnIds, quantity } = entry;
    const bike = BIKES.find((b) => b.id === bikeId);
    const color = FRAME_COLORS.find((c) => c.id === colorId);
    const battery = BATTERY_OPTIONS.find((b) => b.id === batteryId);
    if (!bike || !color || !battery || !Array.isArray(addOnIds) || typeof quantity !== "number") continue;
    const validAddOns = ADD_ONS.filter((a) => addOnIds.includes(a.id)).map((a) => a.id);

    const item = createItem(
      { bikeId: bike.id, colorId: color.id, batteryId: battery.id, addOnIds: validAddOns },
      quantity,
    );
    const existing = merged.get(item.id);
    merged.set(
      item.id,
      existing ? { ...existing, quantity: clampQuantity(existing.quantity + item.quantity) } : item,
    );
  }
  return [...merged.values()];
}

/* -------------------------------------------------------------------------- */
/*                 External store (localStorage-backed, client)               */
/* -------------------------------------------------------------------------- */

const EMPTY_ITEMS: readonly ReservationItem[] = Object.freeze([]);

let storeItems: readonly ReservationItem[] | null = null;
const listeners = new Set<() => void>();

function readStorage(): readonly ReservationItem[] {
  try {
    return parseStoredItems(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    // Storage may be unavailable (privacy mode, disabled cookies, quota).
    return EMPTY_ITEMS;
  }
}

function writeStorage(items: readonly ReservationItem[]): void {
  try {
    if (items.length === 0) window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore write failures — state still works in-memory for this session.
  }
}

function emit(): void {
  listeners.forEach((listener) => listener());
}

function handleStorageEvent(event: StorageEvent): void {
  if (event.key !== null && event.key !== STORAGE_KEY) return;
  storeItems = readStorage();
  emit();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (listeners.size === 1) window.addEventListener("storage", handleStorageEvent);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", handleStorageEvent);
  };
}

function getSnapshot(): readonly ReservationItem[] {
  if (storeItems === null) storeItems = readStorage();
  return storeItems;
}

/**
 * During static prerender and the first hydration pass React uses this
 * snapshot, so server HTML and the initial client render always match.
 * Persisted items are applied immediately after mount.
 */
function getServerSnapshot(): readonly ReservationItem[] {
  return EMPTY_ITEMS;
}

function setStoreItems(update: (prev: readonly ReservationItem[]) => readonly ReservationItem[]): void {
  const next = update(getSnapshot());
  if (next === storeItems) return;
  storeItems = next;
  writeStorage(next);
  emit();
}

/* -------------------------------------------------------------------------- */
/*                                  Provider                                  */
/* -------------------------------------------------------------------------- */

const ReservationContext = createContext<ReservationContextValue | null>(null);

export function ReservationProvider({ children }: { children: ReactNode }) {
  const items = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  const addItem = useCallback((build: BuildConfig, quantity = 1) => {
    const item = createItem(build, quantity);
    setStoreItems((prev) => {
      const existing = prev.find((i) => i.id === item.id);
      if (!existing) return [...prev, item];
      return prev.map((i) =>
        i.id === item.id ? { ...i, quantity: clampQuantity(i.quantity + item.quantity) } : i,
      );
    });
  }, []);

  const updateQuantity = useCallback((id: string, quantity: number) => {
    setStoreItems((prev) => {
      if (!prev.some((i) => i.id === id)) return prev;
      if (quantity <= 0) return prev.filter((i) => i.id !== id);
      return prev.map((i) => (i.id === id ? { ...i, quantity: clampQuantity(quantity) } : i));
    });
  }, []);

  const removeItem = useCallback((id: string) => {
    setStoreItems((prev) => (prev.some((i) => i.id === id) ? prev.filter((i) => i.id !== id) : prev));
  }, []);

  const clearItems = useCallback(() => {
    setStoreItems((prev) => (prev.length === 0 ? prev : EMPTY_ITEMS));
  }, []);

  const value = useMemo<ReservationContextValue>(() => {
    let totalPrice = 0;
    let itemCount = 0;
    for (const item of items) {
      totalPrice += item.unitPrice * item.quantity;
      itemCount += item.quantity;
    }
    return {
      items,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      addItem,
      updateQuantity,
      removeItem,
      clearItems,
      totalPrice,
      itemCount,
    };
  }, [items, isDrawerOpen, openDrawer, closeDrawer, addItem, updateQuantity, removeItem, clearItems]);

  return <ReservationContext.Provider value={value}>{children}</ReservationContext.Provider>;
}

export function useReservation(): ReservationContextValue {
  const context = useContext(ReservationContext);
  if (!context) throw new Error("useReservation must be used within <ReservationProvider>");
  return context;
}
