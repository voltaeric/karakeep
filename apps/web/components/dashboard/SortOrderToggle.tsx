"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipPortal,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useBookmarkSearchState } from "@/lib/hooks/bookmark-search";
import { useTranslation } from "@/lib/i18n/client";
import { useInSearchPageStore } from "@/lib/store/useInSearchPageStore";
import {
  getStoredSortOrder,
  useSortOrderStore,
} from "@/lib/store/useSortOrderStore";
import {
  CalendarArrowDown,
  CalendarArrowUp,
  Check,
  ListFilter,
  SortAsc,
  SortDesc,
} from "lucide-react";

export default function SortOrderToggle() {
  const { t } = useTranslation();
  const isInSearchPage = useInSearchPageStore((state) => state.inSearchPage);
  const { effectiveSearchMode } = useBookmarkSearchState();

  const { sortOrder: currentSort, setSortOrder } = useSortOrderStore();

  // also see related on page enter sortOrder.relevance init
  // in apps/web/app/dashboard/search/page.tsx
  // Local change: on load, and when leaving search, go back to the remembered
  // order (the published-date default if none).
  const restored = useRef(false);
  useEffect(() => {
    if (isInSearchPage) {
      return;
    }
    if (!restored.current || currentSort === "relevance") {
      restored.current = true;
      const stored = getStoredSortOrder();
      if (stored !== currentSort) {
        useSortOrderStore.setState({ sortOrder: stored });
      }
    }
  }, [isInSearchPage, currentSort]);

  if (isInSearchPage && effectiveSearchMode !== "fts") {
    return null;
  }

  return (
    <DropdownMenu>
      {/* The tooltip goes outside the menu's trigger, which cancels the pointer
          press the tooltip closes on, so it sees the press first. */}
      <Tooltip delayDuration={100}>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" aria-label={t("actions.sort.title")}>
              {currentSort === "relevance" && (
                <ListFilter className="size-[18px]" size={18} />
              )}
              {currentSort === "asc" && (
                <SortAsc className="size-[18px]" size={18} />
              )}
              {currentSort === "desc" && (
                <SortDesc className="size-[18px]" size={18} />
              )}
              {currentSort === "pubDesc" && (
                <CalendarArrowDown className="size-[18px]" size={18} />
              )}
              {currentSort === "pubAsc" && (
                <CalendarArrowUp className="size-[18px]" size={18} />
              )}
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipPortal>
          <TooltipContent>{t("actions.sort.title")}</TooltipContent>
        </TooltipPortal>
      </Tooltip>
      <DropdownMenuContent className="w-fit">
        {isInSearchPage && (
          <DropdownMenuItem
            className="cursor-pointer justify-between"
            onClick={() => setSortOrder("relevance")}
          >
            <div className="flex items-center">
              <ListFilter size={16} className="mr-2" />
              <span>{t("actions.sort.relevant_first")}</span>
            </div>
            {currentSort === "relevance" && <Check className="ml-2 h-4 w-4" />}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          className="cursor-pointer justify-between"
          onClick={() => setSortOrder("desc")}
        >
          <div className="flex items-center">
            <SortDesc size={16} className="mr-2" />
            <span>{t("actions.sort.newest_first")}</span>
          </div>
          {currentSort === "desc" && <Check className="ml-2 h-4 w-4" />}
        </DropdownMenuItem>
        <DropdownMenuItem
          className="cursor-pointer justify-between"
          onClick={() => setSortOrder("asc")}
        >
          <div className="flex items-center">
            <SortAsc size={16} className="mr-2" />
            <span>{t("actions.sort.oldest_first")}</span>
          </div>
          {currentSort === "asc" && <Check className="ml-2 h-4 w-4" />}
        </DropdownMenuItem>
        <DropdownMenuItem
          className="cursor-pointer justify-between"
          onClick={() => setSortOrder("pubDesc")}
        >
          <div className="flex items-center">
            <CalendarArrowDown size={16} className="mr-2" />
            <span>Latest published first</span>
          </div>
          {currentSort === "pubDesc" && <Check className="ml-2 h-4 w-4" />}
        </DropdownMenuItem>
        <DropdownMenuItem
          className="cursor-pointer justify-between"
          onClick={() => setSortOrder("pubAsc")}
        >
          <div className="flex items-center">
            <CalendarArrowUp size={16} className="mr-2" />
            <span>Oldest published first</span>
          </div>
          {currentSort === "pubAsc" && <Check className="ml-2 h-4 w-4" />}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
