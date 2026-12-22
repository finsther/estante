CREATE TABLE `achievement_lists` (
	`game_id` integer PRIMARY KEY NOT NULL,
	`steam_app_id` text,
	`searched_name` text NOT NULL,
	`searched_at` integer NOT NULL,
	FOREIGN KEY (`game_id`) REFERENCES `games`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `achievements` (
	`game_id` integer NOT NULL,
	`achievement_id` text NOT NULL,
	`position` integer NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`is_hidden` integer NOT NULL,
	`marked_at` integer,
	`is_unlocked_in_steam` integer DEFAULT false NOT NULL,
	`steam_unlocked_at` integer,
	PRIMARY KEY(`game_id`, `achievement_id`),
	FOREIGN KEY (`game_id`) REFERENCES `games`(`id`) ON UPDATE no action ON DELETE cascade
);
