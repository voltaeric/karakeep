import { create } from "zustand";

import { ZSortOrder, zSortOrder } from "@karakeep/shared/types/bookmarks";

// Local change: the listing defaults to the latest published date, and the last
// non-search choice is remembered in this browser.
export const DEFAULT_SORT_ORDER: ZSortOrder = "pubDesc";
const STORAGE_KEY = "karakeep-sort-order";

export function getStoredSortOrder(): ZSortOrder {
  try {
    const parsed = zSortOrder.safeParse(
      window.localStorage.getItem(STORAGE_KEY),
    );
    if (parsed.success && parsed.data !== "relevance") {
      return parsed.data;
    }
  } catch {
    // No localStorage (server render, private mode): use the default.
  }
  return DEFAULT_SORT_ORDER;
}

interface SortOrderState {
  sortOrder: ZSortOrder;
  setSortOrder: (sortOrder: ZSortOrder) => void;
}

export const useSortOrderStore = create<SortOrderState>((set) => ({
  sortOrder: DEFAULT_SORT_ORDER,
  setSortOrder: (sortOrder) => {
    if (sortOrder !== "relevance") {
      try {
        window.localStorage.setItem(STORAGE_KEY, sortOrder);
      } catch {
        // Not remembered, still applied.
      }
    }
    set({ sortOrder });
  },
}));
