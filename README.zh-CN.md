# GMJJ GIF Optimizer

[English](README.md) | 简体中文

一个基于浏览器的 GIF 压缩工具，使用有损 LZW 压缩可将文件体积减少 30%-50%。基于 Vue 3 + Vite 构建，由编译为 WebAssembly 的 [gifsicle](https://github.com/kohler/gifsicle) 提供支持。

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Vue](https://img.shields.io/badge/Vue-3.5-4FC08D?logo=vue.js)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite)

## 特性

- **有损 LZW 压缩** — 与 ezgif.com 相同的算法，由 gifsicle 提供支持
- **100% 客户端处理** — 所有处理都在浏览器本地完成，不会上传到服务器
- **实时预览** — 原图与优化后 GIF 并排对比
- **可调压缩级别** — 滑块范围 1-200，推荐 30-60
- **拖拽上传** — 支持拖拽文件轻松上传

## 截图

<!-- TODO: 添加截图 -->

## 技术栈

- **Vue 3** — Composition API + `<script setup>`
- **Vite** — 快速的构建工具与开发服务器
- **TypeScript** — 类型安全的代码
- **gifsicle-wasm-browser** — 为浏览器编译的 WebAssembly 版 gifsicle

## 快速开始

### 环境要求

- Node.js >= 18
- npm 或 pnpm 或 yarn

### 安装

```bash
# 克隆仓库
git clone https://github.com/your-username/easy-gif-optimizer.git
cd easy-gif-optimizer

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

### 生产构建

```bash
npm run build
```

构建产物会输出到 `dist/` 目录。

### 预览生产构建

```bash
npm run preview
```

### 桌面应用（macOS，Tauri v2）

桌面应用使用 [Tauri v2](https://tauri.app/) 封装（需要 Rust 工具链）。

#### 本地开发

修改代码时不需要重新打 `.dmg` 包，直接用开发模式运行即可：

```bash
npm run app:dev   # 等价于 `tauri dev`
```

- 自动启动 Vite 开发服务器并打开原生 macOS 窗口（WKWebView），加载 `http://localhost:5173`，使用 `base: '/'`（Tauri 会注入 `TAURI_ENV_PLATFORM`，`vite.config.ts` 自动处理）。
- Vue/TS 改动通过 HMR 即时生效；`src-tauri/src/` 下的 Rust 改动会自动重新编译并重启窗口。
- 首次运行会编译 debug 版 Rust 依赖（需要几分钟），之后增量编译很快。
- debug 构建自带 DevTools：右键 →「检查元素」，或按 `Cmd+Option+I`。
- 确保 5173 端口空闲——如果 Vite 换了端口，`tauri dev` 会连不上。

只改界面/逻辑时，也可以直接跑纯网页版：

```bash
npm run dev
# 打开 http://localhost:5173/easy-gif-optimizer/
```

gifsicle 和 gifski 在浏览器里都是纯前端实现，行为与桌面端一致。只有原生保存对话框（下载）和在系统浏览器中打开外链这两项，需要桌面窗口才能真实触发。

#### 打包应用

只在需要可分发的安装包时才需要打包：

```bash
npm run app:build
```

构建产物输出到 `src-tauri/target/release/bundle/`（`macos/ez-gif.app` 和 `dmg/ez-gif_<version>_<arch>.dmg`）。当前构建为 ad-hoc 签名，仅供本机使用；分发给其他 Mac 需要 Developer ID 签名和公证。

#### 自动发布（GitHub Releases）

推送版本 tag 会触发 [`.github/workflows/release.yml`](.github/workflows/release.yml)：在 GitHub 的 macOS runner 上构建 universal 版 macOS `.dmg`（同时支持 Apple Silicon 与 Intel），并创建一个附带安装包的 GitHub Release 草稿。

一条命令自动递增版本号（读取 `package.json` 当前版本，默认递增 patch），同步到 `package-lock.json`、`src-tauri/tauri.conf.json`、`src-tauri/Cargo.toml`、`src-tauri/Cargo.lock`，然后提交、打 tag、推送：

```bash
npm run release               # 递增 patch，如 1.0.0 -> 1.0.1
npm run release -- minor      # 如 1.0.0 -> 1.1.0
npm run release -- major      # 如 1.0.0 -> 2.0.0
npm run release -- 1.2.3      # 指定版本号
```

要求工作区干净。workflow 跑完后在 GitHub 上打开草稿 Release 点击发布即可（如果希望自动发布，把 workflow 里的 `releaseDraft` 改为 `false`）。需要重跑已有 tag 时，在 Actions 里手动运行「Release macOS DMG」并填入 tag 名。

如果只想更新版本文件、自己手动打 tag 推送，使用 `npm run version:set -- 1.1.0`。

workflow 使用默认的 `GITHUB_TOKEN` 和 ad-hoc 签名；后续可通过仓库 secrets 增加 Apple Developer ID 签名与公证。


## 工作原理

本工具使用 [gifsicle](https://github.com/kohler/gifsicle)——一个用于创建和编辑 GIF 图像的命令行工具，通过 [gifsicle-wasm-browser](https://github.com/niczg/gifsicle-wasm-browser) 编译为 WebAssembly。

使用的压缩命令为：

```bash
-O1 --lossy=<level> input.gif -o /out/output.gif
```

- `-O1` — 基础优化
- `--lossy=<level>` — 有损 LZW 压缩（1-200，数值越大体积越小但质量越低）

## 项目结构

```
easy-gif-optimizer/
├── src/
│   ├── App.vue                      # 主应用组件
│   ├── main.ts                      # 入口文件
│   ├── env.d.ts                     # TypeScript 声明
│   └── composables/
│       └── useGifOptimizer.ts       # GIF 压缩逻辑
├── public/
│   └── logo.svg                     # 应用图标
├── index.html
├── package.json
├── vite.config.ts
└── tsconfig.json
```

## 浏览器兼容性

本项目使用 WebAssembly 和现代浏览器 API，支持的浏览器：

- Chrome 57+
- Firefox 52+
- Safari 11+
- Edge 16+

## 许可证

MIT License — 详见 [LICENSE](LICENSE)。

## 致谢

- [gifsicle](https://github.com/kohler/gifsicle) by Eddie Kohler
- [gifsicle-wasm-browser](https://github.com/niczg/gifsicle-wasm-browser) 提供 WebAssembly 构建
- 灵感来自 [ezgif.com](https://ezgif.com/optimize)
