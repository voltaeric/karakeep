# Local changes to Karakeep (Volta's self-hosted build)

This fork is Karakeep **v0.35.0** plus the commits below. Keep this file up to
date whenever a change is added, so an upstream upgrade can carry them over.

Live install: `../selfhost/` (compose, `.env`, `data/`), web on port 28300.
Fork on GitHub: https://github.com/voltaeric/karakeep (remote `fork`).

## Code changes (git commits on top of `v0.35.0`)

Branches stack on each other: `home-filters` → `rss-ai-starred-only` →
`bookmark-read-state` (the newest branch contains everything).
List them any time with `git log --oneline v0.35.0..bookmark-read-state`.

| Commit | Image | What it does | Files |
|---|---|---|---|
| `6bea8480` | filters, filters-2 | Home page filters: list / feed / tag, and an RSS vs. own-bookmarks toggle | `apps/web/components/dashboard/bookmarks/HomeFilters.tsx` (new), `apps/web/app/dashboard/bookmarks/page.tsx` |
| `f5031198` | filters-2 | Qualifier-only searches (e.g. `is:fav`) are answered from the database instead of Meilisearch; each feed name listed once | `HomeFilters.tsx`, `packages/trpc/routers/bookmarks.ts` |
| `91ad48f3` | filters-3 | RSS items only get AI tags / summaries once favourited (favouriting an RSS item queues them) | `apps/workers/workers/inference/{tagging,summarize}.ts`, `packages/trpc/routers/bookmarks.ts` |
| `b78f817a` | filters-4 | Read/unread state: `read` column, `is:read` / `-is:read` search, "Mark as read/unread" in the card menu and bulk actions, read cards dimmed, opening a bookmark marks it read | see the commit; DB migration `0098_add_bookmark_read.sql` |
| `ab26a5a0` | filters-5 | Read cards get a red outline (instead of being dimmed) in grid, masonry, list and compact views; an eye / eye-off toggle (red when read) on the card's hover toolbar next to archive | `apps/web/components/dashboard/bookmarks/BookmarkLayoutAdaptingCard.tsx` |
| `92796a91` | filters-6 | Sort menu gains "Latest published first" / "Oldest published first" (sort orders `pubDesc` / `pubAsc`): orders by the page's published date, falling back to the saved date for pages without one (and for notes/uploads). Works in getBookmarks (lists, tags, feeds, home) and qualifier-only searches such as the home filters. No DB change. Limitation: text searches answered by Meilisearch only know the saved date, so there these two use the saved-date direction | `packages/shared/types/bookmarks.ts`, `packages/trpc/models/bookmarks.ts` (`publishedAtSql()`), `packages/trpc/routers/bookmarks.ts`, `apps/web/components/dashboard/SortOrderToggle.tsx`, test in `packages/trpc/routers/bookmarks.test.ts`, regenerated open-api spec + sdk types |
| `84e4f669` | filters-7 | The listing opens on "Latest published first" (`pubDesc`) instead of the saved date; the last sort picked outside search is remembered per browser (localStorage key `karakeep-sort-order`) and restored on load and after leaving search. Where relevance can't be used it falls back to `pubDesc`. Web only, no server or DB change. Depends on `92796a91` | `apps/web/lib/store/useSortOrderStore.ts` (`getStoredSortOrder()`), `apps/web/components/dashboard/SortOrderToggle.tsx`, `apps/web/components/dashboard/bookmarks/HomeFilters.tsx`, `apps/web/components/dashboard/bookmarks/UpdatableBookmarksGrid.tsx` |
| `0fa97785` | filters-7 | "YouTube" choice in the home filter bar (next to All / RSS feeds / My bookmarks): shows every bookmark whose URL contains `youtube.com` or `youtu.be`, from any feed or saved by hand (query `(url:youtube.com or url:youtu.be)`, answered from the DB). Web only | `apps/web/components/dashboard/bookmarks/HomeFilters.tsx` |
| `87d0057b` | (Android APK) | Android/iOS app: eye / eye-off read toggle on the card action bar and "Mark as read/unread" in the card menu, red outline on read cards, opening a bookmark marks it read; sort menu gains "Latest / Oldest published" (default `pubDesc`); All / RSS feeds / YouTube / My bookmarks chips under the search bar (same query text as the web filter bar, via `searchBookmarks`). Uses the server API from the commits above, so no server change | `apps/mobile/lib/settings.ts`, `apps/mobile/app/dashboard/(tabs)/(home)/index.tsx`, `apps/mobile/app/dashboard/bookmarks/[slug]/index.tsx`, `apps/mobile/components/bookmarks/{BookmarkCard,BookmarkList,BookmarkListHeader,FilteredBookmarkList (new),SourceChips (new)}.tsx`, `apps/mobile/components/bookmarks/card/{ActionBar.tsx,BookmarkCard.tsx,use-bookmark-actions.ts}` |
| `93d932f1` | (Android APK) | Android app fixes after first use: card swipes need 40pt sideways movement to start (`dragOffsetFromLeft/Right`), the full 84pt action width to fire and friction 2 (was 10pt / 42pt / 1.6), so scrolling no longer stars or archives by accident; a swipe-star shows an undo toast like archive. Action bar icons spaced wider (gap 20/24) with tall, narrow hit areas so eye / star / share / menu don't overlap; text clearance next to them updated for the eye icon (date no longer overprinted). The source chips became four icon buttons (LayoutGrid / Rss / Youtube / Bookmark) in one row | `apps/mobile/components/bookmarks/{BookmarkCard,SourceChips}.tsx`, `apps/mobile/components/bookmarks/card/{ActionBar.tsx,use-bookmark-actions.ts}` |

### Things to watch when upgrading

- **DB migration 0098 (`read` column).** The live database already has it.
  If upstream ships its own migration numbered 0098 (or later), renumber ours
  to come after theirs in `packages/db/drizzle/` and `meta/_journal.json`, but
  **keep its `"when"` value (1794227685242)**. Drizzle skips a migration whose
  `when` is older than the last one applied, so it won't try to add the column
  twice. If upstream adds its own read/unread feature, drop ours and move the
  data over instead (ask before doing that).
- `packages/trpc/routers/bookmarks.ts` is touched by four commits; expect
  conflicts there first.
- The published-date sorts compare `bookmarkLinks.datePublished` with
  `bookmarks.createdAt` (really the `lastSavedAt` column); both are unix
  seconds. If upstream changes either column's unit, fix `publishedAtSql()`.
- After a rebase, regenerate the API files: `pnpm --filter @karakeep/open-api
  generate`, then `pnpm --filter @karakeep/sdk generate`. The pre-commit hook
  fails if they are stale.
- `../selfhost/cleanup/compress-images.js` relies on Karakeep's internal asset
  layout and sharp path; recheck it after any upgrade.

## Upgrade recipe

1. `git fetch origin --tags` and create a branch from the new release tag.
2. `git cherry-pick 6bea8480 f5031198 91ad48f3 b78f817a ab26a5a0 92796a91 84e4f669 0fa97785 87d0057b` (or rebase the newest
   branch onto the tag); fix conflicts; regenerate open-api/sdk.
3. `pnpm typecheck` and `pnpm test --filter=@karakeep/shared`.
4. Stop the whole stack (`docker compose stop` in `../selfhost`) — building
   while it runs freezes Docker's 5 GB VM — and back up `data/db.db`.
5. Build (below), point `image:` in `../selfhost/docker-compose.yml` at the new
   tag, `docker compose up -d` (restart web AND chrome together), and check
   `docker compose logs web` for the migration and for
   `[import] Starting import polling worker`.

## How the image is built

A full `docker build` of `docker/Dockerfile` runs out of memory, so the
builder stages are built one at a time and laid over the previous image:

```bash
docker build -f docker/Dockerfile --target db_migrations_builder -t karakeep-db-migrations-builder:TAG .
docker build -f docker/Dockerfile --target web_builder -t karakeep-web-builder:TAG .
docker build -f docker/Dockerfile --target workers_builder -t karakeep-workers-builder:TAG .
```

Overlay Dockerfile (`docker/Dockerfile.overlay`), built with
`--build-arg BASE=<previous image> --build-arg TAG=<builder tag>`. It only works
while the new version's runtime base (node, s6, Debian packages) is the same as
the previous image's; for a real upstream upgrade start from a stock
`ghcr.io/karakeep-app/karakeep:<version>` image as BASE.

## Android app (sideloaded APK)

The phone runs a locally built APK of the dev variant, which installs side by
side with the Play Store app as **"Karakeep (Dev)"** (package
`app.hoarder.hoardermobile.dev`), so it has its own login (server address
`http://100.86.17.27:28300`). It needs no server change and no Expo/EAS or
Sentry account. Built APKs go to `../android-builds/karakeep-dev-<commit>.apk`.

Toolchain (Homebrew, no Android Studio): `openjdk@17`, cask
`android-commandlinetools` (`sdkmanager`), SDK in `~/Library/Android/sdk` with
`platforms;android-37.0`, `build-tools;37.0.0`, NDK 27.1.12297006, cmake 3.22.1.
Check `react-native/gradle/libs.versions.toml` for the versions after an upgrade.

```bash
export JAVA_HOME=/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home
export ANDROID_HOME=$HOME/Library/Android/sdk
cd apps/mobile
SENTRY_DISABLE_AUTO_UPLOAD=true APP_VARIANT=development npx expo prebuild --platform android --no-install
cd android
SENTRY_DISABLE_AUTO_UPLOAD=true APP_VARIANT=development NODE_ENV=production \
  ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
# -> app/build/outputs/apk/release/app-release.apk (JS bundled, debug-key signed)
```

`android/` is generated and git-ignored. Release builds are signed with the
debug key, so an update installs over the previous sideloaded APK; it can't
replace the Play Store app (different package anyway).

## Changes outside the code (in `../selfhost/`)

- `.env`: port 28300 / `NEXTAUTH_URL`, crawler tuning (`CRAWLER_NUM_WORKERS`,
  timeouts), local AI via Ollama (`OLLAMA_BASE_URL`, `INFERENCE_*`,
  `INFERENCE_ENABLE_AUTO_SUMMARIZATION=true`).
- Ollama model `karakeep-tagger`, built from `karakeep-tagger.Modelfile`.
- Daily 04:30 LaunchAgent `local.karakeep.feed-cleanup` running
  `cleanup/archive-old-feeds.sh` (archive RSS items older than 7 days) and
  `cleanup/compress-images.js` (re-encode large images to WebP).
- Data, not code (survives upgrades): topic lists and their rules, feeds.
- Rollback images kept locally: `karakeep-rollback:0.35.0` (stock),
  `karakeep-custom:0.35.0-filters-3`, `-filters-4`, `-filters-5`, `-filters-6`. DB backups in `../selfhost/backups/`.

## Image history

| Image tag | Date | Adds |
|---|---|---|
| `karakeep-custom:0.35.0-filters` / `-filters-2` | 2026-12-04 | Home filters, DB-backed qualifier search |
| `karakeep-custom:0.35.0-filters-3` | 2026-12-06 | RSS AI only when favourited |
| `karakeep-custom:0.35.0-filters-4` | 2026-12-12 | Read/unread state |
| `karakeep-custom:0.35.0-filters-5` | 2026-12-12 | Red outline on read cards, eye toggle on the card hover toolbar |
| `karakeep-custom:0.35.0-filters-6` | 2026-12-12 | Sort by latest / oldest published date |
| `karakeep-custom:0.35.0-filters-7` | 2026-12-12 | Default sort is latest published, remembered per browser; YouTube toggle in the filter bar |
