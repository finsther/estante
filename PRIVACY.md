# Privacy policy

Estante has no accounts, no advertising, no analytics and no telemetry. Its author receives no information about you, your games or how you use the app.

## What stays on your computer

Your library, playtime, edits, marked achievements, images and settings are stored in `%APPDATA%\Estante`. Its log file is there too and is never sent. Your RAWG key and your IGDB credentials are saved encrypted with the protection Windows offers.

A backup is a file saved where you choose, and Estante never sends it anywhere. It holds your library, with the paths of your games, but neither your RAWG key nor your IGDB credentials.

To know what is installed and what you have unlocked, Estante reads the folders you add, what Steam, Epic Games and GOG write on your computer about the games they installed, and Steam's achievement files. To count playtime, it checks which programs are running while a game opened from Estante is being played. None of this leaves your computer, except for the game names described below.

## What Estante sends

When it starts and when your library changes, Estante looks up the games it does not know yet. It asks RAWG only if you have saved a key, and IGDB only if you have saved your credentials. About once a week it also asks Steam again about the achievements of each game. The installed app looks for new versions of itself when it starts and every four hours. These services receive the request and, like any website, your IP address:

| Service                                                                                            | What it receives                                                            | What for                                                    |
| -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ----------------------------------------------------------- |
| [RAWG](https://rawg.io/privacy_policy)                                                             | The game's name, taken from its folder or from its store, and your RAWG key | Genres, release year, description and banners               |
| [IGDB](https://www.twitch.tv/p/legal/privacy-notice/), run by Twitch                               | The game's name, and the id and secret of the app you registered in Twitch  | Covers                                                      |
| [Steam](https://store.steampowered.com/privacy_agreement/), run by Valve                           | The game's name or its Steam app id, without your Steam account             | The list of achievements and how many players have each one |
| [GitHub](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement) | Only the request, with no id of you or your computer                        | New versions of Estante                                     |

If you search for a game by hand, RAWG also receives what you type.

Estante keeps working without a connection. Links open in your browser and store games in their store, which follow their own policies.

## Deleting your data

Uninstall Estante from **Settings → Apps → Installed apps** in Windows. Your library is kept in case you install it again; delete the `%APPDATA%\Estante` folder to remove it.

## Questions

Open an issue at [github.com/finsther/estante](https://github.com/finsther/estante/issues).
