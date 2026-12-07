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
pnpm typecheck
```

`pnpm check` runs typecheck, lint and format checking together.

## Build

Build the website to `/public`:

```sh
pnpm build
pnpm preview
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
└─ website/   # vue website
```

### Packages

| Package              | Description                                            |
| -------------------- | ------------------------------------------------------ |
| `@grab/level-format` | `.level` protobuf definitions, node types and helpers  |
| `@grab/level-loader` | three.js loader that builds a scene from `.level` data |

### Pages

Separate page routes are in `website/src/pages/`.

| Route            | Page          | Folder           |
| ---------------- | ------------- | ---------------- |
| `/`              | homepage      | `homepage/`      |
| `/levels`        | level browser | `level-browser/` |
| `/levels/viewer` | level viewer  | `level-viewer/`  |
| `/player`        | player viewer | `player-viewer/` |
| `/curation`      | curation      | `curation/`      |

### Website Source

| Folder            | Description        |
| ----------------- | ------------------ |
| `src/pages/`      | routed pages       |
| `src/components/` | sjared components  |
| `src/lib/`        | main JS/TS sources |
| `src/requests/`   | API requests       |
| `src/stores/`     | pinia stores       |
| `src/assets/`     | shared assets      |
| `src/styles/`     | global css         |
