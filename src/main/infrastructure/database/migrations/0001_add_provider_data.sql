CREATE TABLE `provider_data` (
	`game_id` integer NOT NULL,
	`provider` text NOT NULL,
	`provider_game_id` text,
	`source_url` text,
	`metadata` text,
	`raw_data` text,
	`fetched_at` integer NOT NULL,
	PRIMARY KEY(`game_id`, `provider`),
	FOREIGN KEY (`game_id`) REFERENCES `games`(`id`) ON UPDATE no action ON DELETE cascade
);
