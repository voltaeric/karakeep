"use client";

// Filter bar for the home page: pick a list, an RSS feed or a tag, and switch
// between everything, bookmarks that came from RSS feeds, and bookmarks you
// saved yourself. The choices live in the URL (?list=&feed=&tag=&source=) and
// are turned into a regular search query, so the server side is unchanged.
import { ReactNode, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useSortOrderStore } from "@/lib/store/useSortOrderStore";
import { cn } from "@/lib/utils";
import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
} from "@tanstack/react-query";
import { Check, ChevronsUpDown, X } from "lucide-react";

import { useBookmarkLists } from "@karakeep/shared-react/hooks/lists";
import { useTagAutocomplete } from "@karakeep/shared-react/hooks/tags";
import { useDebounce } from "@karakeep/shared-react/hooks/use-debounce";
import { useTRPC } from "@karakeep/shared-react/trpc";

import BookmarksGrid from "./BookmarksGrid";
import BookmarksGridSkeleton from "./BookmarksGridSkeleton";

type Source = "all" | "rss" | "youtube" | "mine";

interface Option {
  value: string;
  label: string;
}

function quote(value: string) {
  // The search syntax has no escapes, so drop quotes from the name.
  return `"${value.replaceAll('"', "")}"`;
}

function buildQuery(f: {
  list: string;
  feed: string;
  tag: string;
  source: Source;
}) {
  const parts = ["-is:archived"];
  if (f.list) parts.push(`list:${quote(f.list)}`);
  if (f.feed) parts.push(`feed:${quote(f.feed)}`);
  if (f.tag) parts.push(`tag:${quote(f.tag)}`);
  if (f.source === "rss") parts.push("source:rss");
  if (f.source === "mine") parts.push("-source:rss");
  // Local change: every YouTube video, whichever feed (or you) added it.
  if (f.source === "youtube") parts.push("(url:youtube.com or url:youtu.be)");
  return parts.join(" ");
}

function FilterCombobox({
  placeholder,
  value,
  options,
  onChange,
  onSearchChange,
}: {
  placeholder: string;
  value: string;
  options: Option[];
  onChange: (value: string) => void;
  // When set, the caller filters the options (e.g. server-side tag search).
  onSearchChange?: (search: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setSearch("");
          onSearchChange?.("");
        }
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn(
            "h-9 w-full min-w-0 justify-between sm:w-52",
            value && "border-primary",
          )}
        >
          <span className={cn("truncate", !value && "text-muted-foreground")}>
            {value
              ? (options.find((o) => o.value === value)?.label ?? value)
              : placeholder}
          </span>
          {value ? (
            <X
              className="!pointer-events-auto size-4 shrink-0 opacity-50 hover:opacity-100"
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
              }}
            />
          ) : (
            <ChevronsUpDown className="size-4 shrink-0 opacity-50" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[--radix-popover-trigger-width] min-w-64 p-0"
        onWheel={(e) => e.stopPropagation()}
      >
        <Command shouldFilter={!onSearchChange}>
          <CommandInput
            placeholder="Search..."
            value={search}
            onValueChange={(v) => {
              setSearch(v);
              onSearchChange?.(v);
            }}
          />
          <CommandList className="max-h-72">
            <CommandEmpty>Nothing found.</CommandEmpty>
            <CommandGroup>
              {options.map((o) => (
                <CommandItem
                  key={o.value}
                  value={o.value}
                  keywords={[o.label]}
                  className="cursor-pointer"
                  onSelect={() => {
                    onChange(o.value === value ? "" : o.value);
                    setOpen(false);
                  }}
                >
                  <Check
                    className={cn(
                      "size-4",
                      o.value === value ? "opacity-100" : "opacity-0",
                    )}
                  />
                  <span className="truncate">{o.label}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function FilteredGrid({ query }: { query: string }) {
  const api = useTRPC();
  let sortOrder = useSortOrderStore((state) => state.sortOrder);
  if (sortOrder === "relevance") {
    sortOrder = "pubDesc";
  }
  const { data, error, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useInfiniteQuery(
      api.bookmarks.searchBookmarks.infiniteQueryOptions(
        { text: query, searchMode: "fts", sortOrder },
        {
          placeholderData: keepPreviousData,
          gcTime: 0,
          initialCursor: null,
          getNextPageParam: (lastPage) => lastPage.nextCursor,
        },
      ),
    );
  if (error) {
    throw error;
  }
  return data ? (
    <BookmarksGrid
      hasNextPage={hasNextPage}
      fetchNextPage={fetchNextPage}
      isFetchingNextPage={isFetchingNextPage}
      bookmarks={data.pages.flatMap((p) => p.bookmarks)}
      isSearch
    />
  ) : (
    <BookmarksGridSkeleton />
  );
}

export default function HomeFilters({ children }: { children: ReactNode }) {
  const api = useTRPC();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const list = searchParams.get("list") ?? "";
  const feed = searchParams.get("feed") ?? "";
  const tag = searchParams.get("tag") ?? "";
  const rawSource = searchParams.get("source");
  const source: Source =
    rawSource === "rss" || rawSource === "youtube" || rawSource === "mine"
      ? rawSource
      : "all";
  const isFiltered = !!(list || feed || tag || source !== "all");

  const setParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const { data: lists } = useBookmarkLists();
  const listOptions = useMemo<Option[]>(() => {
    const seen = new Set<string>();
    return (lists?.data ?? [])
      .map((l) => l.name)
      .filter((name) => !seen.has(name) && !!seen.add(name))
      .sort((a, b) => a.localeCompare(b))
      .map((name) => ({ value: name, label: name }));
  }, [lists]);

  const { data: feeds } = useQuery(api.feeds.list.queryOptions());
  const feedOptions = useMemo<Option[]>(
    () =>
      // `feed:` matches by name, so feeds sharing a name are one choice.
      [...new Set((feeds?.feeds ?? []).map((f) => f.name))]
        .sort((a, b) => a.localeCompare(b))
        .map((name) => ({ value: name, label: name })),
    [feeds],
  );

  const [tagSearch, setTagSearch] = useState("");
  const tagSearchDebounced = useDebounce(tagSearch, 200);
  const { data: tags } = useTagAutocomplete({
    nameContains: tagSearchDebounced,
    select: (data) => data.tags,
  });
  const tagOptions = useMemo<Option[]>(
    () =>
      (tags ?? []).map((t) => ({
        value: t.name,
        label: `${t.name} (${t.numBookmarks})`,
      })),
    [tags],
  );

  const sources: { value: Source; label: string }[] = [
    { value: "all", label: "All" },
    { value: "rss", label: "RSS feeds" },
    { value: "youtube", label: "YouTube" },
    { value: "mine", label: "My bookmarks" },
  ];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex h-9 rounded-md border p-0.5">
          {sources.map((s) => (
            <Button
              key={s.value}
              size="sm"
              variant={source === s.value ? "secondary" : "ghost"}
              className="h-full px-3"
              onClick={() =>
                setParam("source", s.value === "all" ? "" : s.value)
              }
            >
              {s.label}
            </Button>
          ))}
        </div>
        <FilterCombobox
          placeholder="All lists"
          value={list}
          options={listOptions}
          onChange={(v) => setParam("list", v)}
        />
        <FilterCombobox
          placeholder="All feeds"
          value={feed}
          options={feedOptions}
          onChange={(v) => setParam("feed", v)}
        />
        <FilterCombobox
          placeholder="All tags"
          value={tag}
          options={tagOptions}
          onChange={(v) => setParam("tag", v)}
          onSearchChange={setTagSearch}
        />
        {isFiltered && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.replace(pathname, { scroll: false })}
          >
            Clear
          </Button>
        )}
      </div>
      {isFiltered ? (
        <FilteredGrid query={buildQuery({ list, feed, tag, source })} />
      ) : (
        children
      )}
    </div>
  );
}
