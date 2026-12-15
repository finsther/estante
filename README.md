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

| Script                 | What it does                                                          |
| ---------------------- | --------------------------------------------------------------------- |
| `pnpm dev`             | Runs the app with hot reload                                          |
| `pnpm build`           | Builds main, preload and renderer into `out/`                         |
| `pnpm check`           | Type checking, ESLint, Stylelint, Prettier and unit tests             |
| `pnpm test`            | Unit tests with Vitest                                                |
| `pnpm test:end-to-end` | Builds the app and opens it with Playwright                           |
| `pnpm tokens`          | Regenerates `src/renderer/theme/tokens.css` from `design/tokens.json` |

## Layout

```
src/
  main/        Main process: the only one that touches the disk and the database
    ipc/       Request handlers, validated with Zod
  preload/     Exposes window.estante to the renderer
  renderer/    React interface
    messages/  Interface text, one file per language
    theme/     Generated tokens and global styles
  shared/
    contract/  IPC channels and the EstanteApi type shared by every process
design/        Design tokens exported from the design system
scripts/       Build-time tools
tests/         End-to-end tests
```

The layers inside `src/main` and the boundaries between processes are enforced by ESLint (`import-x/no-restricted-paths`).

## License

[MIT](LICENSE)
