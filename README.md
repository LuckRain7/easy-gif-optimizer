# GMJJ GIF Optimizer

English | [简体中文](README.zh-CN.md)

A browser-based GIF compression tool that reduces file size by 30%-50% using lossy LZW compression. Built with Vue 3 + Vite, powered by [gifsicle](https://github.com/kohler/gifsicle) compiled to WebAssembly.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Vue](https://img.shields.io/badge/Vue-3.5-4FC08D?logo=vue.js)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite)

## Features

- **Lossy LZW Compression** — Same algorithm as ezgif.com, powered by gifsicle
- **100% Client-Side** — All processing happens in your browser, no server uploads
- **Real-time Preview** — Side-by-side comparison of original vs optimized GIF
- **Adjustable Compression** — Slider from 1-200, recommended range 30-60
- **Drag & Drop** — Easy file upload with drag and drop support

## Screenshots

<!-- TODO: Add screenshots -->

## Tech Stack

- **Vue 3** — Composition API with `<script setup>`
- **Vite** — Fast build tool and dev server
- **TypeScript** — Type-safe code
- **gifsicle-wasm-browser** — Gifsicle compiled to WebAssembly for browser use

## Getting Started

### Prerequisites

- Node.js >= 18
- npm or pnpm or yarn

### Installation

```bash
# Clone the repository
git clone https://github.com/your-username/easy-gif-optimizer.git
cd easy-gif-optimizer

# Install dependencies
npm install

# Start development server
npm run dev
```

### Build for Production

```bash
npm run build
```

The built files will be in the `dist/` directory.

### Preview Production Build

```bash
npm run preview
```

### Desktop App (macOS, Tauri v2)

The desktop app is wrapped with [Tauri v2](https://tauri.app/) (requires the Rust toolchain).

#### Local Development

You don't need to rebuild a `.dmg` to try changes. Run the app in development mode instead:

```bash
npm run app:dev   # same as `tauri dev`
```

- Starts the Vite dev server and opens a native macOS window (WKWebView) pointing at `http://localhost:5173`, using `base: '/'` (Tauri injects `TAURI_ENV_PLATFORM`, so `vite.config.ts` handles this automatically).
- Vue/TS changes apply instantly via HMR; Rust changes in `src-tauri/src/` trigger an automatic rebuild and window restart.
- The first run compiles debug Rust dependencies (takes a few minutes); incremental builds afterwards are fast.
- The debug build has DevTools enabled: right-click → Inspect Element, or `Cmd+Option+I`.
- Make sure port 5173 is free — if Vite picks another port, `tauri dev` won't be able to connect to it.

For UI/logic-only work you can also run the plain web version:

```bash
npm run dev
# open http://localhost:5173/easy-gif-optimizer/
```

Both gifsicle and gifski work in the browser as pure front-end code, matching the desktop behavior. Only the desktop window exercises the native save dialog (download) and opening external links in the system browser.

#### Building the App

Only build when you need a distributable bundle:

```bash
npm run app:build
```

Build artifacts are written to `src-tauri/target/release/bundle/` (`macos/ez-gif.app` and `dmg/ez-gif_<version>_<arch>.dmg`). The build is ad-hoc signed for local use; distributing to other Macs requires Developer ID signing and notarization.

#### Automated Release (GitHub Releases)

Pushing a version tag triggers [`.github/workflows/release.yml`](.github/workflows/release.yml), which builds a universal macOS `.dmg` (Apple Silicon + Intel) on a GitHub-hosted macOS runner and creates a draft GitHub Release with the installer attached.

One command bumps the version automatically (reads the current version from `package.json`, defaults to a patch bump), syncs it to `package-lock.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`, `src-tauri/Cargo.lock`, commits, tags, and pushes:

```bash
npm run release               # patch bump, e.g. 1.0.0 -> 1.0.1
npm run release -- minor      # e.g. 1.0.0 -> 1.1.0
npm run release -- major      # e.g. 1.0.0 -> 2.0.0
npm run release -- 1.2.3      # explicit version
```

The working tree must be clean. After the workflow finishes, open the draft release on GitHub and publish it (set `releaseDraft: false` in the workflow if you want releases published automatically). To rebuild an existing tag, run the "Release macOS DMG" workflow manually with the tag name.

Use `npm run version:set -- 1.1.0` if you only want to update the version files and tag/push manually.

The workflow uses the default `GITHUB_TOKEN` and ad-hoc signing; Apple Developer ID signing and notarization can be added later via repository secrets.


## How It Works

This tool uses [gifsicle](https://github.com/kohler/gifsicle), a command-line tool for creating and editing GIF images, compiled to WebAssembly via [gifsicle-wasm-browser](https://github.com/niczg/gifsicle-wasm-browser).

The compression command used is:

```bash
-O1 --lossy=<level> input.gif -o /out/output.gif
```

- `-O1` — Basic optimization
- `--lossy=<level>` — Lossy LZW compression (1-200, higher = smaller but lower quality)

## Project Structure

```
easy-gif-optimizer/
├── src/
│   ├── App.vue                      # Main application component
│   ├── main.ts                      # Entry point
│   ├── env.d.ts                     # TypeScript declarations
│   └── composables/
│       └── useGifOptimizer.ts       # GIF compression logic
├── public/
│   └── logo.svg                     # Application logo
├── index.html
├── package.json
├── vite.config.ts
└── tsconfig.json
```

## Browser Compatibility

This project uses WebAssembly and modern browser APIs. Supported browsers:

- Chrome 57+
- Firefox 52+
- Safari 11+
- Edge 16+

## License

MIT License - see [LICENSE](LICENSE) for details.

## Acknowledgments

- [gifsicle](https://github.com/kohler/gifsicle) by Eddie Kohler
- [gifsicle-wasm-browser](https://github.com/niczg/gifsicle-wasm-browser) for the WebAssembly build
- Inspired by [ezgif.com](https://ezgif.com/optimize)
