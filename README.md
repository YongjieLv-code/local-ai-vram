# 本地 AI 硬件显存测算与多站模型跑分对比

纯前端静态化中文工具站：自动识别浏览器所在设备的显卡与 Apple Silicon 统一内存，实时测算开源 AI 模型的量化显存占用、长上下文 KV Cache 开销与生成速度，并聚合 LMArena、Artificial Analysis、SWE-bench Verified、LiveBench、GPQA、VBench 等多站权威测评跑分图。

## 核心特性

- **零安装本地硬件识别**：基于 WebGL / WebGPU 自动识别设备显卡与带宽（探测完成后立即释放临时上下文），支持手动切换显卡、调节显存与多卡数量。
- **全量开源模型与上下文模拟**：覆盖 170+ 主流开源模型，支持 Q2_K–F16 量化对照、4K–256K 上下文 KV Cache（FP16 / Q8_0 / Q4_0）实时模拟，内置 Ollama / HF-Mirror / 魔搭 ModelScope / llama.cpp / LM Studio / vLLM 一键复制命令。
- **多网站跑分对比榜（`/benchmarks`）**：同屏展示 LMArena、Artificial Analysis、SWE-bench Verified、LiveBench 2.0、GPQA Diamond、AA Image Arena、VBench 与 Jev Decision Index 横向对比图，支持按开源/本机可跑筛选并直达显存测算页。
- **硬件对比 & 天梯图导出**：支持双设备对比、双 Mac 雷电互联估算、自定义参数显存速算，以及 S–F 天梯图一键导出高清 PNG。
- **纯静态导出（`output: "export"`）**：全量预渲染 500+ 静态 HTML 页面，零服务器成本，可直接托管至 Cloudflare Pages / Vercel / EdgeOne Pages / Nginx。

## 技术栈

- **Monorepo**：pnpm Workspace（`packages/models` + `packages/compatibility` + `apps/web`）
- **前端**：Next.js 16 (App Router + Static Export) + React 19 + Tailwind CSS v4
- **交互组件**：[bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass)（克制应用于悬浮底栏、分段器、滑块、开关与主动作按钮）

## 本地开发

```bash
pnpm install
pnpm dev       # 启动本地开发服务 http://localhost:3456
pnpm typecheck # TypeScript 类型检查
pnpm build     # 生成纯静态产物至 apps/web/out/
```

## 开源致谢

- 模型目录与兼容评分核心算法衍生自 [midudev/canirun.ai](https://github.com/midudev/canirun.ai)（MIT License）
- 液态玻璃交互控件来自 [bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass)（MIT License）
