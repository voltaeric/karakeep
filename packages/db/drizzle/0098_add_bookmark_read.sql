ALTER TABLE `bookmarks` ADD `read` integer DEFAULT false NOT NULL;--> statement-breakpoint
CREATE INDEX `bookmarks_userId_read_idx` ON `bookmarks` (`userId`,`read`);