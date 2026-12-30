# Estante

A desktop library for the games installed on your computer. Windows 11 first, offline first, dark theme with Material 3 Expressive.

- Gathers the games in your folders and the ones installed in Steam, Epic Games and GOG, and opens them.
- Counts how long you play each game opened from Estante.
- Shows genres, descriptions, banners and achievements, and lets you correct the details and choose your own images.
- Marks your favorite games, groups games in collections, and filters the library by them.

The interface is in Spanish and English.

## Download

Get the installer from [Releases](https://github.com/finsther/estante/releases/latest). It installs Estante for your Windows user, without administrator rights. The installer is not signed, so Windows warns the first time it runs: choose **Más información** and then **Ejecutar de todas formas**.

From 0.7.0 on, Estante downloads new versions by itself and installs them when you quit it, or right away if you choose **Reiniciar**. To uninstall it, go to **Settings → Apps → Installed apps** in Windows.

See the [privacy policy](PRIVACY.md) for what Estante stores and what it sends to other services.

## First steps

1. The games installed in Steam, Epic Games and GOG appear by themselves.
2. For the others, choose **Añadir juego → Añadir carpeta de juegos** and pick the folder that holds the folders of your games, such as `D:\Games`. Each folder inside it is a game.
3. For a game kept somewhere else, choose **Añadir juego → Añadir un ejecutable** and pick its `.exe`.
4. If a game opens the wrong program, choose another one in **Detalles → Cambiar ejecutable**.

Genres, descriptions and banners need a [RAWG key](#game-metadata), and automatic covers need [access to IGDB](#game-covers). Without them everything else works, and you can write the details and choose the images yourself.

## Store games

Every time it starts, Estante adds the games installed in Steam, Epic Games and GOG. It only reads what each store writes on the computer, with no account and no network:

| Store      | What Estante reads                                           | How it opens a game                        |
| ---------- | ------------------------------------------------------------ | ------------------------------------------ |
| Steam      | `steamapps/libraryfolders.vdf` and `appmanifest_*.acf`       | Through Steam                              |
| Epic Games | `%ProgramData%\Epic\EpicGamesLauncher\Data\Manifests\*.item` | Through the Epic Games Launcher            |
| GOG        | `HKEY_LOCAL_MACHINE\SOFTWARE\WOW6432Node\GOG.com`            | Through GOG Galaxy, or directly without it |

Epic Games and GOG do not document these places, so they may change without notice. In development, `ESTANTE_STEAM_FOLDER`, `ESTANTE_EPIC_MANIFESTS_FOLDER` and `ESTANTE_GOG_GAMES_KEY` point Estante at other ones.

## Launch parameters

**Detalles → Editar → Parámetros de inicio** holds what Estante passes to the executable of a game every time it opens it, written as after the path in a Windows shortcut, such as `-profile "D:\Games\My profile"`. They never go through a command interpreter. Steam, Epic Games and GOG open their own games, so theirs have no such field.

A game that asks for administrator rights gets them too: Estante opens it through a temporary shortcut, because Windows only asks for permission when its shell opens the program.

## Language

Estante speaks the first language of Windows it knows, Spanish or English, and English when it knows none. **Ajustes → Sistema → Idioma** changes it right away. In development, `ESTANTE_SYSTEM_LOCALE` stands in for the language of the system.

Each language has one file in `src/renderer/messages` and another in `src/main/messages`, and TypeScript checks that none of them misses a text. Genres and descriptions come from RAWG in English; only the genres are translated.

## Achievements

Detalles shows the achievements of every game as a wall of medals, with the details of the chosen one and a checkbox to mark it by hand. A mark made by the user and an unlock recorded by Steam are stored apart and never mixed. Hidden achievements are revealed one by one, and stay revealed until the user hides them again.

An achievement that 10% of the players or fewer have is rare and wears gold. Steam's files do not tell that percentage, so Estante asks `IPlayerService/GetGameAchievements` for it once a week, also for the games installed from Steam. Without a connection the last known percentages stay.

- Steam games: the list and the real unlocks come from the files Steam keeps in `appcache/stats`, with no account and no network. A game Steam has not opened on this computer yet gets its list from Steam's web service.
- Every other game: Estante looks for the game's name in Steam's store and reads its list from `IPlayerService/GetGameAchievements`. Neither request needs a key. Steam does not document these two addresses, so they may change without notice; the lists already saved keep working.

Lists are saved, so they work offline, and are refreshed once a week.

## Playtime

Estante counts the time of the games opened from it while it runs, in the tray too: closing the window leaves it there unless **Ajustes → Sistema → Seguir en la bandeja al cerrar** is off. The time the computer spends asleep is not counted.

A game is running while any program in its folder is, so one that starts with a launcher counts whole. When its executable was chosen in another folder, the programs in that one count too. An executable in a folder it shares with other programs, such as Downloads or a folder with several games, counts only itself.

## Statistics

Estadísticas shows how much was played each day of a week or a month, how that compares with the period before, and which games were played most. It only counts games opened from Estante. A session that crosses midnight is split between both days, and the time of a game stays after the game leaves the library.

## Backup

**Ajustes → Copia de seguridad** saves the whole library in one `.estante` file: games, playtime, marked achievements, edits, images and settings. The RAWG and IGDB keys stay out, because they are encrypted for one computer.

Restoring replaces the current library, which is kept as `replaced-library.estante` in Estante's data folder (`%APPDATA%\Estante`) and can be restored the same way. A backup from an older version is updated on the way in; one from a newer version is rejected. A backup says which program opens each game and with which parameters, so only restore files you trust.

The file is a SQLite database with the images in a table of their own.

## Game metadata

Genres, developers, release year, description and rating come from [RAWG](https://rawg.io). Once the user saves a RAWG key, Estante looks up every game it does not know yet when it starts and whenever games are added, and saves what it finds, so the library keeps working offline.

Estante ships without a RAWG key: each user gets their own at [rawg.io/apidocs](https://rawg.io/apidocs) and saves it in **Ajustes → Datos de juegos**, where it is kept encrypted. Without a key, games keep the name of their folder or the one their store gives them.

RAWG's terms ask for a link to RAWG wherever its data is shown; Inicio and Detalles show "Datos de RAWG" next to it.

## Game covers

Once the user saves their access to [IGDB](https://www.igdb.com), Estante looks up the cover of every game by its name and release year and saves it, so it is shown offline. A cover chosen by the user always wins over IGDB's. A game without a cover in IGDB is looked up again after a week.

Estante ships without credentials. IGDB is free for non-commercial use and takes the ones of an app registered in Twitch:

1. Turn on two-factor authentication in the Twitch account.
2. Register an app in the [Twitch developer console](https://dev.twitch.tv/console/apps/create) with `http://localhost` as its OAuth redirect URL and **Confidential** as its client type.
3. Press **New Secret** and save the client ID and the secret in **Ajustes → Carátulas**, where they are kept encrypted.

## Controller

Estante can be used with a controller that reports the [standard layout](https://w3c.github.io/gamepad/#remapping), such as an Xbox one:

| Control             | What it does                                             |
| ------------------- | -------------------------------------------------------- |
| D-pad or left stick | Moves the focus to the closest element in that direction |
| A                   | Presses the focused element                              |
| B                   | Closes the open dialog or menu, or goes back to Inicio   |
| Y                   | Opens the on-screen keyboard for the focused text field  |

A opens the on-screen keyboard too, except in the search of Inicio once it shows a result, where it opens that game. While the keyboard is open:

| Control | What it does                               |
| ------- | ------------------------------------------ |
| A       | Types the highlighted key                  |
| X       | Deletes the character before the cursor    |
| Y       | Types a space                              |
| LB / RB | Moves the cursor                           |
| Menu, B | Closes the keyboard and keeps what's typed |

Estante only listens to the controller while its window is in front, so it never moves behind a game. Choosing a file still needs a keyboard or a mouse.

## Development

It takes Node.js 24 (see `.tool-versions`) and pnpm, which comes through Corepack:

```bash
corepack enable
pnpm install
pnpm dev
```

## Scripts

| Script                   | What it does                                                                    |
| ------------------------ | ------------------------------------------------------------------------------- |
| `pnpm dev`               | Runs the app with hot reload                                                    |
| `pnpm build`             | Builds main, preload and renderer into `out/`                                   |
| `pnpm check`             | Type checking, ESLint, Stylelint, Prettier and unit tests                       |
| `pnpm test`              | Unit tests with Vitest                                                          |
| `pnpm test:end-to-end`   | Downloads Electron if missing, builds the app and opens it with Playwright      |
| `pnpm tokens`            | Regenerates `src/renderer/theme/tokens.css` from `design/tokens.json`           |
| `pnpm database:generate` | Creates a migration after changing `src/main/infrastructure/database/schema.ts` |
| `pnpm package:directory` | Packages the app for the current system into `release/`, without an installer   |
| `pnpm package:windows`   | Builds the Windows installer into `release/` (run it on Windows)                |

## Branches and releases

- `main` holds the published version. It only moves forward to a version that is ready in `develop`.
- `develop` gathers what goes into the next version.
- Each feature or fix has its own short branch, created from `develop`, and returns to it through a pull request with **Rebase and merge**.

To release a version, raise it in `package.json` through a pull request to `develop`. Then move `main` to `develop` and push the tag, which starts the installer:

```
git switch develop
git pull
git switch main
git pull
git merge --ff-only develop
git push origin main
git tag v0.8.0
git push origin v0.8.0
```

## Windows installer

Pushing a tag such as `v0.6.0` runs the [Windows installer](.github/workflows/windows-installer.yml) workflow: it checks that the tag matches the version in `package.json`, builds the installer on GitHub and leaves it in a draft release. It can also be run by hand to get an installer without a release.

To build it on your own computer, run `pnpm package:windows` on Windows. The installer is written to `release/<version>/Estante-<version>-instalador.exe`.

## Automatic updates

The installed app looks for a newer release on GitHub when it starts and every four hours, with [electron-updater](https://www.electron.build/). A release reaches the installed copies once its draft is published, and it must keep the three files the workflow uploads: the installer, its `.blockmap` and `latest.yml`. Drafts and prereleases are ignored. `pnpm dev` never updates itself.

Without a signature, an update is only checked against the SHA-512 in `latest.yml`, which comes from the same release.

## Code signing

Releases are not signed, which is why Windows SmartScreen warns the first time the installer runs.

## Layout

```
src/
  main/        Main process: the only one that writes to the database
    domain/          Pure rules, such as choosing a game's executable
    application/     Use cases
    ports/           Interfaces the use cases depend on
    infrastructure/  SQLite, the worker client, game launching and logging
    ipc/             Request handlers and events, validated with Zod
  worker/      Utility process for slow disk work, such as scanning folders
  preload/     Exposes window.estante to the renderer
  renderer/    React interface
    routing/     Routes: Inicio (/), Biblioteca (/library) and Ajustes (/settings)
    layout/      Application shell and navigation rail
    features/    One folder per screen or feature
    components/  Shared React Aria components
    gamepad/     Focus movement with a controller
    on-screen-keyboard/  Typing with a controller
    api/         Queries and main-process events
    messages/    Interface text, one file per language
    theme/       Generated tokens, global styles and the dynamic color scheme
  shared/
    contract/  IPC channels and the EstanteApi type shared by every process
build/         App icon for the installer: icon.svg is the source of icon.png (512 px)
design/        Design tokens exported from the design system
scripts/       Build-time tools
tests/         End-to-end tests
```

The layers inside `src/main` and the boundaries between processes are enforced by ESLint (`import-x/no-restricted-paths`).

## License

[MIT](LICENSE)
