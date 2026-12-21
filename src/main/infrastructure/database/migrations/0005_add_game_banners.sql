CREATE TABLE `game_images` (
	`game_id` integer NOT NULL,
	`kind` text NOT NULL,
	`source_url` text NOT NULL,
	`file_name` text NOT NULL,
	`saved_at` integer NOT NULL,
	PRIMARY KEY(`game_id`, `kind`),
	FOREIGN KEY (`game_id`) REFERENCES `games`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
ALTER TABLE `provider_data` ADD `banner_image_url` text;--> statement-breakpoint
-- Games matched before banners existed already have RAWG's answer stored, so their banner address comes from it.
UPDATE `provider_data` SET `banner_image_url` = json_extract(`raw_data`, '$.background_image') WHERE `provider` = 'rawg' AND json_extract(`raw_data`, '$.background_image') LIKE 'https://%';
