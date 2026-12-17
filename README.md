# Estante

A desktop library for the games installed on your computer. Windows 11 first, offline first, dark theme with Material 3 Expressive.

## Requirements

- Node.js 24 (see `.tool-versions`)
- pnpm through Corepack: `corepack enable`

## Getting started

```bash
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

## Windows installer

The installer is built and signed on a Windows machine, never in CI. The code signing certificate stays in that machine's certificate store; electron-builder only receives its thumbprint.

1. Find the thumbprint of your code signing certificate in PowerShell:

   ```powershell
   Get-ChildItem Cert:\CurrentUser\My -CodeSigningCert | Format-List Subject, Thumbprint
   ```

2. Build the installer with that thumbprint:

   ```powershell
   $env:ESTANTE_CERTIFICATE_SHA1 = '<thumbprint>'
   pnpm package:windows
   ```

The installer is written to `release/<version>/Estante-<version>-instalador.exe`. Without `ESTANTE_CERTIFICATE_SHA1` the installer is built unsigned, and Windows SmartScreen warns before running it.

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
    api/         Queries and main-process events
    messages/    Interface text, one file per language
    theme/       Generated tokens, global styles and the dynamic color scheme
  shared/
    contract/  IPC channels and the EstanteApi type shared by every process
design/        Design tokens exported from the design system
scripts/       Build-time tools
tests/         End-to-end tests
```

The layers inside `src/main` and the boundaries between processes are enforced by ESLint (`import-x/no-restricted-paths`).

## License

[MIT](LICENSE)
