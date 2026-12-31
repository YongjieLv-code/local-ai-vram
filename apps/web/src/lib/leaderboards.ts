import {
  AA_BENCHMARKS,
  INTELLIGENCE_INDEX_RETRIEVED_AT,
  INTELLIGENCE_INDEX_SOURCE_URL,
  getActiveParamsBillions,
  getIntelligenceIndex,
  getMemoryProfile,
  models,
  type AIModel,
} from "@vramlens/models";
import {
  evaluateModelComplete,
  type Grade,
  type HardwareInfo,
  type ModelStatus,
} from "@vramlens/compatibility";
import { getDefaultQuant } from "@/lib/catalog";

export type LeaderboardCategory = "all" | "overall" | "coding" | "reasoning" | "multimodal";

export interface LeaderboardEntry {
  name: string;
  vendor: string;
  score: number;
  openWeight: boolean;
  /** Links to local /model/[id] catalog when available */
  modelId?: string;
  note?: string;
  sourceUrl?: string;
  /* Enriched dynamically for current user hardware */
  vramGB?: number;
  grade?: Grade;
  status?: ModelStatus;
  toksPerSec?: number | null;
}

export interface SiteLeaderboard {
  id: string;
  siteName: string;
  metricName: string;
  category: Exclude<LeaderboardCategory, "all">;
  unit: string;
  sourceUrl: string;
  updatedAt: string;
  footnote: string;
  minAxis: number;
  maxAxis: number;
  entries: LeaderboardEntry[];
}

export interface RecentLeaderboardChange {
  site: string;
  date: string;
  headline: string;
  detail: string;
  sourceUrl: string;
}

export const RECENT_LEADERBOARD_CHANGES: RecentLeaderboardChange[] = [
  {
    site: "LMArena (Chatbot Arena)",
    date: "2026-12",
    headline: "开源梯队站稳 1480+ Elo",
    detail: "DeepSeek V4 Pro 与 Qwen 3.8 系列紧追 GPT-6.3 Astra / Gemini 4 / Claude Opus 5.6 组成的 1500+ 闭源梯队。",
    sourceUrl: "https://lmarena.ai",
  },
  {
    site: "Artificial Analysis v5",
    date: INTELLIGENCE_INDEX_RETRIEVED_AT,
    headline: "Kimi K3.1 Pro 领跑 v5.1.1 开源榜",
    detail: "Kimi K3.1 Pro (43.2) 与 DeepSeek V4.1 Flash (39.6)、GLM-5.4 (37.2) 位列当前开源权重智力指数前三。",
    sourceUrl: INTELLIGENCE_INDEX_SOURCE_URL,
  },
  {
    site: "SWE-bench Verified",
    date: "2026-12",
    headline: "开源编程 Agent 逼近 96% 饱和线",
    detail: "在 Agent 框架加持下，DeepSeek V4 Pro (96.4%)、GLM-5.3 (95.4%) 已与 Claude Opus 5 / GPT-5.6 持平。",
    sourceUrl: "https://www.swebench.com",
  },
  {
    site: "LiveBench 2.0",
    date: "2026-12",
    headline: "推理分项开源追平闭源榜首",
    detail: "LiveBench 2.0 防污染推理集上，Qwen4 Max 取得 92.2% 与 Claude Opus 5.5 并列第一，Mistral 5 Flash 达 91.6%。",
    sourceUrl: "https://livebench.ai",
  },
];

const MODEL_MAP = new Map<string, AIModel>(models.map((m) => [m.id, m]));

function enrichEntry(entry: LeaderboardEntry, hardware: HardwareInfo): LeaderboardEntry {
  if (!entry.modelId) return entry;
  const model = MODEL_MAP.get(entry.modelId);
  if (!model) return entry;
  const quant = getDefaultQuant(model);
  const ev = evaluateModelComplete(quant.vramGB, hardware, model.paramsBillions, {
    activeParamsBillions: getActiveParamsBillions(model),
    memoryProfile: getMemoryProfile(model),
  });
  return {
    ...entry,
    vramGB: quant.vramGB,
    grade: ev.grade,
    status: ev.status,
    toksPerSec: ev.toksPerSec,
  };
}

export function buildSiteLeaderboards(hardware: HardwareInfo): SiteLeaderboard[] {
  // 1. LMArena (Chatbot Arena) Text Elo
  const lmArenaEntries: LeaderboardEntry[] = [
    { name: "GPT-6.3 Astra (Max)", vendor: "OpenAI", score: 1532, openWeight: false },
    { name: "Gemini 4 Carbon", vendor: "Google", score: 1520, openWeight: false },
    { name: "Claude Opus 5.6", vendor: "Anthropic", score: 1512, openWeight: false },
    { name: "Claude Fable 5.2", vendor: "Anthropic", score: 1504, openWeight: false },
    { name: "DeepSeek V4 Pro", vendor: "DeepSeek", score: 1486, openWeight: true, modelId: "deepseek-v4-pro" },
    { name: "Qwen3.8 2.4T", vendor: "Alibaba", score: 1478, openWeight: true, modelId: "qwen3.8-2.4t-a95b" },
    { name: "Kimi K3.1 Pro", vendor: "Moonshot", score: 1462, openWeight: true, modelId: "kimi-k3.1-pro" },
    { name: "GLM-5.4", vendor: "Z.ai", score: 1454, openWeight: true, modelId: "glm-5.4" },
    { name: "DeepSeek R1", vendor: "DeepSeek", score: 1438, openWeight: true, modelId: "deepseek-r1" },
    { name: "Gemma 4 31B", vendor: "Google", score: 1396, openWeight: true, modelId: "gemma4-31b-it" },
  ];

  // 2. Artificial Analysis Intelligence Index v5 (Closed frontier reference + EXACT local open-weights snapshot)
  const aaV5Open: LeaderboardEntry[] = models
    .map((m) => {
      const idx = getIntelligenceIndex(m.id);
      if (!idx || !idx.version.startsWith("v5")) return null;
      return {
        name: m.name,
        vendor: m.provider,
        score: idx.score,
        openWeight: true,
        modelId: m.id,
        note: idx.version,
        sourceUrl: idx.url,
      } satisfies LeaderboardEntry;
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x))
    .sort((a, b) => b.score - a.score)
    .slice(0, 12);

  const aaV5Entries: LeaderboardEntry[] = [
    { name: "Claude Opus 5.6 (Max)", vendor: "Anthropic", score: 65.2, openWeight: false, note: "闭源参照" },
    { name: "GPT-6.3 Astra (Max)", vendor: "OpenAI", score: 62.4, openWeight: false, note: "闭源参照" },
    { name: "Gemini 4 Carbon", vendor: "Google", score: 60.1, openWeight: false, note: "闭源参照" },
    ...aaV5Open,
  ].sort((a, b) => b.score - a.score);

  // 3. SWE-bench Verified (Software Engineering Coding)
  const sweEntries: LeaderboardEntry[] = [
    { name: "Claude Opus 5", vendor: "Anthropic", score: 96.5, openWeight: false },
    { name: "DeepSeek V4 Pro", vendor: "DeepSeek", score: 96.4, openWeight: true, modelId: "deepseek-v4-pro" },
    { name: "GPT-5.6 Sol", vendor: "OpenAI", score: 96.2, openWeight: false },
    { name: "GLM-5.3", vendor: "Z.ai", score: 95.4, openWeight: true, modelId: "glm-5.3" },
    { name: "Claude Fable 5", vendor: "Anthropic", score: 95.2, openWeight: false },
    { name: "Kimi K3", vendor: "Moonshot", score: 93.4, openWeight: true, modelId: "kimi-k3" },
    { name: "Qwen3.8 27B", vendor: "Alibaba", score: 85.8, openWeight: true, modelId: "qwen3.8-27b" },
    { name: "Gemini 3.7 Pro", vendor: "Google", score: 80.6, openWeight: false },
    { name: "MiniMax M3", vendor: "MiniMax", score: 80.5, openWeight: true, modelId: "minimax-m3" },
    { name: "Kimi K2.6", vendor: "Moonshot", score: 80.2, openWeight: true, modelId: "kimi-k2.6" },
  ];

  // 4. LiveBench 2.0 (Contamination-free Reasoning & Overall)
  const liveBenchEntries: LeaderboardEntry[] = [
    { name: "Qwen4 Max", vendor: "Alibaba", score: 92.2, openWeight: true, modelId: "qwen4-35b-a3b", note: "推理分项" },
    { name: "Claude Opus 5.5", vendor: "Anthropic", score: 92.2, openWeight: false, note: "推理分项" },
    { name: "Claude Opus 5.6", vendor: "Anthropic", score: 92.1, openWeight: false, note: "综合 87.4" },
    { name: "Mistral 5 Flash", vendor: "Mistral AI", score: 91.6, openWeight: true, modelId: "mistral-5-flash-preview", note: "推理分项" },
    { name: "Claude Sonnet 5.5", vendor: "Anthropic", score: 91.6, openWeight: false, note: "推理分项" },
    { name: "Gemini 4 Carbon", vendor: "Google", score: 90.6, openWeight: false, note: "推理分项" },
    { name: "GPT-6.2 Sol", vendor: "OpenAI", score: 90.6, openWeight: false, note: "推理分项" },
    { name: "Gemini 4 Neon", vendor: "Google", score: 85.7, openWeight: false, note: "综合总分" },
    { name: "GPT-6.3 Astra", vendor: "OpenAI", score: 85.0, openWeight: false, note: "编程 88.6%" },
  ];

  // 5. GPQA Diamond (Exact local snapshot from aa-benchmarks.json)
  const gpqaEntries: LeaderboardEntry[] = Object.entries(AA_BENCHMARKS.models)
    .filter(([, v]) => v.modality === "text")
    .sort(([, a], [, b]) => b.score - a.score)
    .slice(0, 15)
    .map(([id, v]) => {
      const m = MODEL_MAP.get(id);
      return {
        name: m?.name ?? v.aaName,
        vendor: m?.provider ?? v.source,
        score: v.score,
        openWeight: true,
        modelId: m ? id : undefined,
        sourceUrl: v.aaUrl,
      };
    });

  // 6. AA Image Arena T2I Elo (Exact local snapshot)
  const imageEntries: LeaderboardEntry[] = Object.entries(AA_BENCHMARKS.models)
    .filter(([, v]) => v.modality === "image")
    .sort(([, a], [, b]) => b.score - a.score)
    .map(([id, v]) => {
      const m = MODEL_MAP.get(id);
      return {
        name: m?.name ?? v.aaName,
        vendor: m?.provider ?? v.source,
        score: Math.round(v.score),
        openWeight: true,
        modelId: m ? id : undefined,
        sourceUrl: v.aaUrl,
      };
    });

  // 7. VBench Video Generation (Exact local snapshot)
  const videoEntries: LeaderboardEntry[] = Object.entries(AA_BENCHMARKS.models)
    .filter(([, v]) => v.modality === "video")
    .sort(([, a], [, b]) => b.score - a.score)
    .map(([id, v]) => {
      const m = MODEL_MAP.get(id);
      return {
        name: m?.name ?? v.aaName,
        vendor: m?.provider ?? v.source,
        score: v.score,
        openWeight: true,
        modelId: m ? id : undefined,
        sourceUrl: v.aaUrl,
      };
    });

  // 8. Jev Decision Index (Exact local snapshot)
  const decisionEntries: LeaderboardEntry[] = Object.entries(AA_BENCHMARKS.models)
    .filter(([, v]) => v.modality === "decision")
    .sort(([, a], [, b]) => b.score - a.score)
    .slice(0, 10)
    .map(([id, v]) => {
      const m = MODEL_MAP.get(id);
      return {
        name: m?.name ?? v.aaName,
        vendor: m?.provider ?? v.source,
        score: v.score,
        openWeight: true,
        modelId: m ? id : undefined,
        sourceUrl: v.aaUrl,
      };
    });

  const boards: SiteLeaderboard[] = [
    {
      id: "lmarena",
      siteName: "LMArena (Chatbot Arena)",
      metricName: "人类盲测文本对话 Elo 天梯",
      category: "overall",
      unit: "Elo",
      sourceUrl: "https://lmarena.ai",
      updatedAt: "2026-12",
      footnote: "由全球用户双盲投票统计的对话偏好 Elo 积分；蓝条为开源权重模型。",
      minAxis: 1320,
      maxAxis: 1550,
      entries: lmArenaEntries,
    },
    {
      id: "aa-intelligence",
      siteName: "Artificial Analysis",
      metricName: "Intelligence Index v5 综合智力指数",
      category: "overall",
      unit: "分",
      sourceUrl: INTELLIGENCE_INDEX_SOURCE_URL,
      updatedAt: INTELLIGENCE_INDEX_RETRIEVED_AT,
      footnote: "开源条目直接读取官方 v5.1.1 / v5.0.2 实测快照，顶部附闭源旗舰参照线。",
      minAxis: 0,
      maxAxis: 70,
      entries: aaV5Entries,
    },
    {
      id: "swebench",
      siteName: "SWE-bench Verified",
      metricName: "真实 GitHub 软件工程修复率",
      category: "coding",
      unit: "%",
      sourceUrl: "https://www.swebench.com",
      updatedAt: "2026-12",
      footnote: "衡量模型结合编程 Agent 框架解决真实代码仓 Issue 的通过率（含 vals.ai / 官方记录）。",
      minAxis: 70,
      maxAxis: 100,
      entries: sweEntries,
    },
    {
      id: "livebench",
      siteName: "LiveBench 2.0",
      metricName: "防污染实时动态评测（推理 / 综合）",
      category: "reasoning",
      unit: "%",
      sourceUrl: "https://livebench.ai",
      updatedAt: "2026-12",
      footnote: "每月定期刷新题库以彻底消除训练数据污染，客观评估逻辑推理与编程实力。",
      minAxis: 75,
      maxAxis: 96,
      entries: liveBenchEntries,
    },
    {
      id: "gpqa",
      siteName: "GPQA Diamond",
      metricName: "研究生级科学问答准确率（开源榜）",
      category: "reasoning",
      unit: "%",
      sourceUrl: "https://artificialanalysis.ai/evaluations/gpqa-diamond",
      updatedAt: AA_BENCHMARKS.retrievedAt,
      footnote: "Artificial Analysis 汇总的高难度物理、化学与生物科学问答开源模型实测排行。",
      minAxis: 70,
      maxAxis: 98,
      entries: gpqaEntries,
    },
    {
      id: "image-arena",
      siteName: "AA Image Arena",
      metricName: "开源文生图模型盲测 Elo",
      category: "multimodal",
      unit: "Elo",
      sourceUrl: "https://artificialanalysis.ai/image/leaderboard/text-to-image",
      updatedAt: AA_BENCHMARKS.retrievedAt,
      footnote: "聚焦支持本地部署的开源绘图模型（FLUX、Qwen-Image、混元等）画质盲测排名。",
      minAxis: 920,
      maxAxis: 1260,
      entries: imageEntries,
    },
    {
      id: "vbench",
      siteName: "VBench Leaderboard",
      metricName: "开源视频生成综合质量评测",
      category: "multimodal",
      unit: "%",
      sourceUrl: "https://huggingface.co/spaces/Vchitect/VBench_Leaderboard",
      updatedAt: AA_BENCHMARKS.retrievedAt,
      footnote: "综合画面美学、运动流畅度与语义一致性的开源文生视频评测基准。",
      minAxis: 75,
      maxAxis: 90,
      entries: videoEntries,
    },
    {
      id: "jev-decision",
      siteName: "Jev Decision Index",
      metricName: "结构化分类与决策评测",
      category: "reasoning",
      unit: "pts",
      sourceUrl: "https://huggingface.co/spaces/multimodalart/jev-decision-index",
      updatedAt: AA_BENCHMARKS.retrievedAt,
      footnote: "针对单次前向推理、文本重排与决策分类模型的专项评测分数。",
      minAxis: 0,
      maxAxis: 100,
      entries: decisionEntries,
    },
  ];

  return boards.map((board) => ({
    ...board,
    entries: board.entries.map((e) => enrichEntry(e, hardware)),
  }));
}
