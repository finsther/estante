-- An edition ("Definitive Edition") is now also looked for among the results for its base game's full name, so games that were not found get searched again.
DELETE FROM `provider_data` WHERE `provider_game_id` IS NULL;
