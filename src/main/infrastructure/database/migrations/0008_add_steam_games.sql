PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_game_launch` (
	`game_id` integer PRIMARY KEY NOT NULL,
	`executable_path` text,
	`game_folder_path` text NOT NULL,
	`launch_arguments` text DEFAULT '' NOT NULL,
	`watched_executable_path` text,
	FOREIGN KEY (`game_id`) REFERENCES `games`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_game_launch`("game_id", "executable_path", "game_folder_path", "launch_arguments", "watched_executable_path") SELECT "game_id", "executable_path", "game_folder_path", "launch_arguments", "watched_executable_path" FROM `game_launch`;--> statement-breakpoint
DROP TABLE `game_launch`;--> statement-breakpoint
ALTER TABLE `__new_game_launch` RENAME TO `game_launch`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
ALTER TABLE `games` ADD `store_name` text;--> statement-breakpoint
ALTER TABLE `games` ADD `is_installed` integer DEFAULT true NOT NULL;