-- Names with an edition ("Definitive Edition") are now also searched without it, so games that were not found get searched again.
DELETE FROM `provider_data` WHERE `provider_game_id` IS NULL;
