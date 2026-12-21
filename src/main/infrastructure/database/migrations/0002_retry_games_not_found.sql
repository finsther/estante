-- Game names are now matched more loosely, so games that were not found get searched again.
DELETE FROM `provider_data` WHERE `provider_game_id` IS NULL;
