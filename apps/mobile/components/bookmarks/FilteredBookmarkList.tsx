import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import QueryPageState from "@/components/QueryPageState";
import useAppSettings from "@/lib/settings";

import { useTRPC } from "@karakeep/shared-react/trpc";

import BookmarkList from "./BookmarkList";

/** Bookmarks matching a search query, in the user's chosen sort order. */
export default function FilteredBookmarkList({
  text,
  header,
}: {
  text: string;
  header?: React.ReactElement;
}) {
  const api = useTRPC();
  const queryClient = useQueryClient();
  const { settings } = useAppSettings();
  const {
    data,
    isPending,
    error,
    fetchNextPage,
    hasNextPage,
    isFetching,
    isFetchingNextPage,
    refetch,
  } = useInfiniteQuery(
    api.bookmarks.searchBookmarks.infiniteQueryOptions(
      {
        text,
        searchMode: "fts",
        sortOrder: settings.bookmarkSortOrder,
        includeContent: false,
      },
      {
        initialCursor: null,
        getNextPageParam: (lastPage) => lastPage.nextCursor,
      },
    ),
  );

  if (!data) {
    return <QueryPageState error={error} onRetry={() => refetch()} />;
  }

  return (
    <BookmarkList
      bookmarks={data.pages.flatMap((p) => p.bookmarks)}
      header={header}
      onRefresh={() => {
        queryClient.invalidateQueries(
          api.bookmarks.searchBookmarks.pathFilter(),
        );
        queryClient.invalidateQueries(api.bookmarks.getBookmark.pathFilter());
      }}
      fetchNextPage={() => {
        if (hasNextPage && !isFetching) {
          void fetchNextPage({ cancelRefetch: false });
        }
      }}
      isFetchingNextPage={isFetchingNextPage}
      isRefreshing={isPending}
    />
  );
}
