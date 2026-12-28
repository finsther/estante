CREATE TABLE `cover_searches` (
	`game_id` integer PRIMARY KEY NOT NULL,
	`searched_name` text NOT NULL,
	`searched_release_year` integer,
	`searched_at` integer NOT NULL,
	`provider_game_id` text,
	`image_url` text,
	FOREIGN KEY (`game_id`) REFERENCES `games`(`id`) ON UPDATE no action ON DELETE cascade
);
