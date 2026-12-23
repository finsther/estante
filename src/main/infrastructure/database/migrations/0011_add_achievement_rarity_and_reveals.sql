ALTER TABLE `achievement_lists` ADD `rarity_checked_at` integer;--> statement-breakpoint
ALTER TABLE `achievements` ADD `is_revealed` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `achievements` ADD `player_percentage` real;