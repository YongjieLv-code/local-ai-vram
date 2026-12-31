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
import snapshotRaw from "@vramlens/models/leaderboards-snapshot.json";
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

interface SnapshotBoard {
  updatedAt: string;
  footnote: string;
  minAxis: number;
  maxAxis: number;
  closedReference?: LeaderboardEntry[];
  entries: LeaderboardEntry[];
}

interface LeaderboardSnapshot {
  generatedAt: string;
  recentChanges: RecentLeaderboardChange[];
  boards: {
    lmarena: SnapshotBoard;
    "aa-intelligence": SnapshotBoard;
    swebench: SnapshotBoard;
    livebench: SnapshotBoard;
  };
}

const snapshot = snapshotRaw as LeaderboardSnapshot;

export const SNAPSHOT_GENERATED_AT: string = snapshot.generatedAt;
export const RECENT_LEADERBOARD_CHANGES: RecentLeaderboardChange[] = snapshot.recentChanges;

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
  const lmBoard = snapshot.boards.lmarena;
  const aaBoard = snapshot.boards["aa-intelligence"];
  const sweBoard = snapshot.boards.swebench;
  const lbBoard = snapshot.boards.livebench;

  // Artificial Analysis Intelligence Index v5:
  // If updater pulled live API entries into aaBoard.entries, use them; otherwise merge local open-weights snapshot + closed reference.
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

  const aaEntries: LeaderboardEntry[] =
    aaBoard.entries.length >= 5
      ? aaBoard.entries
      : [...(aaBoard.closedReference ?? []), ...aaV5Open].sort((a, b) => b.score - a.score);

  // GPQA Diamond (local snapshot from aa-benchmarks.json)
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

  // AA Image Arena T2I Elo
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

  // VBench Video Generation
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

  // Jev Decision Index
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
      updatedAt: lmBoard.updatedAt,
      footnote: lmBoard.footnote,
      minAxis: lmBoard.minAxis,
      maxAxis: lmBoard.maxAxis,
      entries: lmBoard.entries,
    },
    {
      id: "aa-intelligence",
      siteName: "Artificial Analysis",
      metricName: "Intelligence Index 综合智力指数",
      category: "overall",
      unit: "分",
      sourceUrl: INTELLIGENCE_INDEX_SOURCE_URL,
      updatedAt: aaBoard.updatedAt || INTELLIGENCE_INDEX_RETRIEVED_AT,
      footnote: aaBoard.footnote,
      minAxis: aaBoard.minAxis,
      maxAxis: aaBoard.maxAxis,
      entries: aaEntries,
    },
    {
      id: "swebench",
      siteName: "SWE-bench Verified",
      metricName: "真实 GitHub 软件工程修复率",
      category: "coding",
      unit: "%",
      sourceUrl: "https://www.swebench.com",
      updatedAt: sweBoard.updatedAt,
      footnote: sweBoard.footnote,
      minAxis: sweBoard.minAxis,
      maxAxis: sweBoard.maxAxis,
      entries: sweBoard.entries,
    },
    {
      id: "livebench",
      siteName: "LiveBench",
      metricName: "防污染动态综合评测均分",
      category: "reasoning",
      unit: "%",
      sourceUrl: "https://livebench.ai",
      updatedAt: lbBoard.updatedAt,
      footnote: lbBoard.footnote,
      minAxis: lbBoard.minAxis,
      maxAxis: lbBoard.maxAxis,
      entries: lbBoard.entries,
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
