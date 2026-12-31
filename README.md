# 本地 AI 硬件显存测算与多站模型跑分对比

纯前端静态化中文工具站：自动识别浏览器所在设备的显卡与 Apple Silicon 统一内存，实时测算开源 AI 模型的量化显存占用、长上下文 KV Cache 开销与生成速度，并聚合 LMArena、Artificial Analysis、SWE-bench Verified、LiveBench、GPQA、VBench 等多站权威测评跑分图。

## 本地开发

```bash
pnpm install
pnpm dev                  # 启动本地开发服务 http://localhost:3456
pnpm update:leaderboards  # 手动拉取最新多站榜单快照
pnpm typecheck            # TypeScript 类型检查
pnpm build                # 生成纯静态产物至 apps/web/out/
```

## 部署到 Cloudflare（推荐，零服务器成本）

### 方式一：Cloudflare Pages 关联 GitHub 自动部署（推荐）
1. 在 Cloudflare 控制台进入 **Workers & Pages → Create → Pages → Connect to Git**，选择本仓库 `local-ai-vram`。
2. 构建参数填写：
   - **Framework preset**：`None`
   - **Build command**：`pnpm install && pnpm build`
   - **Build output directory**：`apps/web/out`
   - **Environment variables**：`NODE_VERSION` = `22`
3. 之后每当 `main` 分支有代码提交或定时脚本更新榜单快照，Cloudflare Pages 会自动重新打包并全球发布。

### 方式二：Cloudflare Workers Static Assets（命令行 / Wrangler）
项目根目录已内置 [wrangler.jsonc](./wrangler.jsonc)，也可直接使用 Wrangler 部署静态资源：
```bash
pnpm deploy:cf
```

## 定时自动更新榜单快照

仓库已内置 [`.github/workflows/update-leaderboards.yml`](./.github/workflows/update-leaderboards.yml) 与 [`scripts/update-leaderboards.mjs`](./scripts/update-leaderboards.mjs)：
- **执行计划**：每天北京时间 10:00（UTC 02:00）自动执行，也支持在 GitHub Actions 页面随时点击 **Run workflow** 手动触发。
- **自动校验**：拉取新快照后会先执行 `pnpm typecheck` 与 `pnpm build`，确认构建无误才 commit 推送到 `main`，从而自动触发 Cloudflare Pages 重新部署。
- **可选 Secrets（在 GitHub 仓库 Settings → Secrets and variables → Actions 配置）**：
  - `ARTIFICIAL_ANALYSIS_API_KEY`：在 artificialanalysis.ai 申请免费 Developer Key 后填入，可全量自动刷新 AA Intelligence Index 闭源与开源最新分数；未配置时自动保留现有快照。
  - `CF_DEPLOY_HOOK_URL`：可选，若你在 Cloudflare Pages 关闭了自动 Git 部署，可填入 Deploy Hook URL 主动触发重建。
  - `HF_TOKEN`：可选，手动勾选刷新 HuggingFace 热度统计时提高速率上限。

## 开源致谢

- 模型目录与兼容评分核心算法衍生自 [midudev/canirun.ai](https://github.com/midudev/canirun.ai)（MIT License）
- 液态玻璃交互控件来自 [bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass)（MIT License）
