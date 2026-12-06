# GRAB Website

## Setup

Requires `Node.js` 24 and `pnpm`.

```sh
pnpm install
```

## Development

Run the Vite website at `https://127.0.0.1:5173`:

```sh
pnpm dev
```

## Linting & Formatting

```sh
pnpm lint
pnpm format
```

Editor integration:

| Editor  | Config                                                                               |
| ------- | ------------------------------------------------------------------------------------ |
| VS Code | Install ESLint and Prettier extensions                                               |
| Neovim  | Setup `prettier` with a formatting plugin, and `vtsls` and `vue-language-server` lsp |

## Build

Build the website to `/public`:

```sh
pnpm build
pnpm --filter @grab/website preview
```

## Shell Scripts

Development helper scripts in `scripts/`:

| Script                                | Description                         |
| ------------------------------------- | ----------------------------------- |
| `bump-version.sh major\|minor\|patch` | Bump the project version and commit |
| `generate.sh`                         | Run proto helpers codegen           |
| `downscale-textures.sh`               | Downscale level loader textures     |
| `copy-cosmetics.sh`                   | Copy game cosmetics for the website |

## Project Structure

```sh
.
├─ .github/   # github actions
├─ .vscode/   # vscode settings
├─ functions/ # cloudflare functions
├─ packages/  # pnpm packages
├─ scripts/   # scripts for development
├─ website/   # website and level viewer
```
