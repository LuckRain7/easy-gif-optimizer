# EASY GIF Optimizer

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
