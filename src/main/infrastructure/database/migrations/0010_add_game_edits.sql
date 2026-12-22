CREATE TABLE `game_edits` (
	`game_id` integer PRIMARY KEY NOT NULL,
	`edits` text NOT NULL,
	FOREIGN KEY (`game_id`) REFERENCES `games`(`id`) ON UPDATE no action ON DELETE cascade
);
