CREATE TABLE `game_launch` (
	`game_id` integer PRIMARY KEY NOT NULL,
	`executable_path` text NOT NULL,
	`game_folder_path` text NOT NULL,
	`launch_arguments` text DEFAULT '' NOT NULL,
	`watched_executable_path` text,
	FOREIGN KEY (`game_id`) REFERENCES `games`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `games` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`store` text NOT NULL,
	`store_game_id` text NOT NULL,
	`library_folder_id` integer,
	`added_at` integer NOT NULL,
	`is_hidden` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`library_folder_id`) REFERENCES `library_folders`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `games_store_game_unique` ON `games` (`store`,`store_game_id`);--> statement-breakpoint
CREATE TABLE `library_folders` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`path` text NOT NULL,
	`added_at` integer NOT NULL,
	`last_scanned_at` integer,
	`is_found` integer DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `library_folders_path_unique` ON `library_folders` (`path`);