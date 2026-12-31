<div align="center">

<img src="apps/web/src/app/icon.svg" alt="agent2027.cv" width="76" height="76" />

# agent2027.cv

**本地 AI 硬件显存测算 · 多网站大模型跑分对比**

*浏览器本地识别显卡与 Apple Silicon 统一内存，实时测算 175+ 开源模型的量化显存、长上下文 KV Cache 开销与生成速度，同屏聚合全球主流测评榜单。*

<p>
  <a href="https://agent2027.cv">
    <img src="https://img.shields.io/badge/Live-agent2027.cv-0071e3?style=flat-square" alt="Live Site" />
  </a>
  <img src="https://img.shields.io/badge/Next.js-16_Static-111318?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/React-19-0a84ff?style=flat-square&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-38bdf8?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Deploy-Cloudflare_Pages-f38020?style=flat-square&logo=cloudflare&logoColor=white" alt="Cloudflare Pages" />
  <img src="https://img.shields.io/badge/Auto_Sync-GitHub_Actions-22c55e?style=flat-square&logo=githubactions&logoColor=white" alt="GitHub Actions" />
</p>

[核心特性](#-核心特性) · [多站跑分数据](#-多站跑分聚合) · [架构与自动同步](#-架构与自动更新流水线) · [本地开发](#-本地开发) · [Cloudflare 部署](#-部署到-cloudflare)

</div>

---

## ✨ 核心特性

| 模块 | 能力亮点 |
|---|---|
| **本地零安装硬件探测** | 基于 WebGL / WebGPU 自动识别 NVIDIA、AMD、Apple Silicon、Intel 与移动端硬件规格（探测后即时释放临时上下文）；支持手动切换显卡、滑动微调显存与多卡数量（1× / 2× / 4×），100% 本地测算不上传隐私。 |
| **175+ 开源模型与上下文模拟** | 覆盖 DeepSeek、Qwen、GLM、Kimi、MiniMax、Gemma、Llama、Mistral、FLUX、Wan、LTX 等主流模型；支持 `Q2_K`–`F16` 全量化表与 `4K`–`256K` 上下文 **KV Cache（FP16 / Q8_0 / Q4_0）** 实时显存模拟。 |
| **多网站权威跑分聚合（`/benchmarks`）** | 一屏汇总 LMArena、Artificial Analysis、SWE-bench Verified、LiveBench、GPQA、AA Image Arena、VBench 与 Jev Decision 榜单，支持按 **全部 / 仅看开源 / 仅看本机可跑** 筛选，点击开源模型直达显存测算页。 |
| **国内部署命令与天梯图** | 内置 **Ollama、HF-Mirror 国内加速、魔搭 ModelScope、llama.cpp、LM Studio、vLLM** 一键复制命令；支持双机对比、双 Mac 雷电互联估算、任意参数显存速算及 **S–F 天梯图高清 PNG 导出**。 |
| **极简交互与双语外观** | Apple 极简视觉层级（浅灰白 / 纯黑深色一键切换），克制融合 [liquid-glass](https://github.com/bilalgursen/liquid-glass) WebGL2 液态玻璃控件（悬浮底栏、分段器、滑块、开关与动作按钮），全站支持 **简体中文 / English** 无刷新切换。 |

---

## 📊 多站跑分聚合

`/benchmarks` 页面聚合 8 个独立评测维度，清晰区分 **本机可跑开源模型**、**需更大显存开源模型** 与 **闭源旗舰参照**：

| 测评网站 / 榜单 | 维度 | 自动更新策略 | 是否需要 Key |
|---|---|---|---|
| **SWE-bench Verified** | 软件工程真实 GitHub Issue 修复率 | GitHub Actions 直连官方仓库 `leaderboards.json` 去重同步 | 免 Key |
| **LiveBench** | 防污染月度动态综合均分 | 自动发现官方最新 `table_*.csv` + `categories_*.json` 按类均分 | 免 Key |
| **Artificial Analysis** | Intelligence Index 综合智力指数 | 支持官方 Developer API v2 全量自动同步（无 Key 时保留快照） | 可选免费 Key |
| **LMArena (Chatbot Arena)** | 人类双盲对话偏好 Elo | 外置快照维护并直达官网核对 | 免 Key |
| **GPQA Diamond** | 研究生级科学问答（111 款开源） | 内置官方实测快照并附单模型原文链接 | 免 Key |
| **AA Image Arena** | 开源文生图盲测 Elo | 内置官方实测快照 | 免 Key |
| **VBench Leaderboard** | 开源视频生成综合质量 | 内置官方实测快照 | 免 Key |
| **Jev Decision Index** | 结构化分类与决策评测 | 内置官方实测快照 | 免 Key |

---

## 🧭 架构与自动更新流水线

项目采用纯静态导出（`output: "export"`，预渲染 190+ 静态 HTML 页面），结合 GitHub Actions 定时抓取榜单快照，推送后自动触发 Cloudflare 全球边缘网络重新部署——**零后端运维、零服务器费用**。

```mermaid
flowchart LR
    Cron["GitHub Actions 定时任务<br/>每日 10:00 (CST) / 手动触发"] --> Script["scripts/update-leaderboards.mjs<br/>单站隔离容错 + 合理性校验"]
    Script --> Snapshot["packages/models/src/<br/>leaderboards-snapshot.json"]
    Snapshot --> Verify["pnpm typecheck & pnpm build<br/>构建通过才提交"]
    Verify --> Push["自动 Commit 推送至 main"]
    Push --> CF["Cloudflare Pages / Workers<br/>自动构建并发布 apps/web/out"]
```

### 目录结构

```text
.
├── .github/workflows/
│   └── update-leaderboards.yml   # 每日定时同步榜单并验证构建
├── scripts/
│   └── update-leaderboards.mjs   # 零依赖 Node 抓取与别名映射脚本
├── packages/
│   ├── models/                   # 175+ 开源模型库、量化公式、KV Cache、中文摘要与部署命令
│   └── compatibility/            # GPU / Apple Silicon / 移动端硬件库、浏览器探测与评分引擎
├── apps/web/                     # Next.js 16 + React 19 + Tailwind v4 静态前端
│   └── src/
│       ├── app/                  # /, /benchmarks, /models, /model/[id], /compare, /tier, /vram/[size]
│       ├── components/           # Apple 极简业务组件 + liquid-glass 交互控件
│       ├── config/site.ts        # 域名、预设硬件与显存档位配置
│       └── lib/                  # 双语 i18n、目录索引与多站榜单组装
└── wrangler.jsonc                # Cloudflare Workers Static Assets 配置
```

---

## 🚀 本地开发

**环境要求**：Node.js `>= 22`、`pnpm >= 11`

```bash
# 安装依赖
pnpm install

# 启动本地开发服务（默认 http://localhost:3456）
pnpm dev

# 手动同步一次最新多站榜单快照（附加 --hf 可同步刷新 HuggingFace 热度）
pnpm update:leaderboards
pnpm update:leaderboards:hf

# TypeScript 检查与纯静态生产构建（产物输出至 apps/web/out/）
pnpm typecheck
pnpm build
```

---

## ☁️ 部署到 Cloudflare

### 方式一：Cloudflare Pages 关联 GitHub（推荐）

1. 登录 Cloudflare 控制台，进入 **Workers & Pages → Create → Pages → Connect to Git**，选择 `local-ai-vram`；
2. 构建配置填写如下：

| 配置项 | 值 |
|---|---|
| **Framework preset** | `None` |
| **Build command** | `pnpm install && pnpm build` |
| **Build output directory** | `apps/web/out` |
| **Environment variables** | `NODE_VERSION` = `22` |

3. 绑定自定义域名（如 `agent2027.cv`）即可上线；后续定时脚本每次向 `main` 推送新快照，Cloudflare Pages 会自动重建发布。

### 方式二：Cloudflare Workers Static Assets（Wrangler CLI）

仓库已包含 [wrangler.jsonc](./wrangler.jsonc)，可直接命令行一键部署：

```bash
pnpm deploy:cf
```

<details>
<summary><b>⚙️ 可选 GitHub Actions Secrets 配置（点击展开）</b></summary>

在 GitHub 仓库的 **Settings → Secrets and variables → Actions** 中按需添加：

| Secret 名称 | 说明 |
|---|---|
| `ARTIFICIAL_ANALYSIS_API_KEY` | 在 [artificialanalysis.ai](https://artificialanalysis.ai) 申请免费 Developer Key，开启后自动同步最新 Intelligence Index 闭源与开源数据。 |
| `CF_DEPLOY_HOOK_URL` | 若在 Cloudflare Pages 关闭了 Git 自动构建，可填入 Deploy Hook URL 由工作流主动触发重新部署。 |
| `HF_TOKEN` | 手动勾选刷新 HuggingFace 下载量统计时提高 API 速率上限。 |

</details>

---

## 🙏 开源致谢

- 开源模型目录与硬件兼容性评分核心算法衍生自 [midudev/canirun.ai](https://github.com/midudev/canirun.ai)（MIT License）
- 液态玻璃交互控件来自 [bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass)（MIT License）
- 跑分数据源自 [LMArena](https://lmarena.ai)、[Artificial Analysis](https://artificialanalysis.ai)、[SWE-bench](https://www.swebench.com)、[LiveBench](https://livebench.ai) 与 [VBench](https://huggingface.co/spaces/Vchitect/VBench_Leaderboard)
