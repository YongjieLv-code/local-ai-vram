import {
  AA_BENCHMARKS,
  INTELLIGENCE_INDEX_RETRIEVED_AT,
  INTELLIGENCE_INDEX_SOURCE_URL,
  getActiveParamsBillions,
  getIntelligenceIndex,
  getMemoryProfile,
  getProviderLabelZh,
  isChineseModel,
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

export type BenchmarkKey = "gpqa" | "aa-v5" | "image-elo" | "video-vbench";

export interface BenchmarkMeta {
  key: BenchmarkKey;
  title: string;
  shortTitle: string;
  unit: string;
  sourceName: string;
  sourceUrl: string;
  updatedAt: string;
  description: string;
  minScore: number;
  maxScore: number;
}

export const BENCHMARK_METAS: Record<BenchmarkKey, BenchmarkMeta> = {
  gpqa: {
    key: "gpqa",
    title: "GPQA Diamond 科学推理",
    shortTitle: "GPQA 推理",
    unit: "%",
    sourceName: "Artificial Analysis",
    sourceUrl: "https://artificialanalysis.ai/evaluations/gpqa-diamond",
    updatedAt: AA_BENCHMARKS.retrievedAt,
    description: "研究生级物理、化学与生物高难度科学问答准确率（%），衡量开源大模型的深度推理上限。",
    minScore: 20,
    maxScore: 100,
  },
  "aa-v5": {
    key: "aa-v5",
    title: "AA 综合智力指数 (v5)",
    shortTitle: "综合智力 v5",
    unit: "分",
    sourceName: "Artificial Analysis",
    sourceUrl: INTELLIGENCE_INDEX_SOURCE_URL,
    updatedAt: INTELLIGENCE_INDEX_RETRIEVED_AT,
    description: "Artificial Analysis Intelligence Index v5 系列综合评分，融合代码、数学、推理与指令遵循。",
    minScore: 0,
    maxScore: 55,
  },
  "image-elo": {
    key: "image-elo",
    title: "AA Image Arena 文生图",
    shortTitle: "AI 绘图 Elo",
    unit: "Elo",
    sourceName: "Artificial Analysis Image Arena",
    sourceUrl: "https://artificialanalysis.ai/image/leaderboard/text-to-image",
    updatedAt: AA_BENCHMARKS.retrievedAt,
    description: "基于人类盲测对战统计的文生图模型 Elo 天梯积分，分数越高代表画面质量与指令还原越佳。",
    minScore: 900,
    maxScore: 1300,
  },
  "video-vbench": {
    key: "video-vbench",
    title: "VBench 视频生成评测",
    shortTitle: "AI 视频 VBench",
    unit: "%",
    sourceName: "VBench Leaderboard",
    sourceUrl: "https://huggingface.co/spaces/Vchitect/VBench_Leaderboard",
    updatedAt: AA_BENCHMARKS.retrievedAt,
    description: "覆盖画质、时间一致性与动态幅度的开源视频生成综合评分（%）。",
    minScore: 70,
    maxScore: 92,
  },
};

export interface BenchmarkRow {
  model: AIModel;
  id: string;
  name: string;
  providerZh: string;
  isChinese: boolean;
  score: number;
  versionTag?: string;
  sourceName: string;
  sourceUrl: string;
  vramGB: number;
  quant: string;
  grade: Grade;
  status: ModelStatus;
  toksPerSec: number | null;
}

export function getBenchmarkRows(key: BenchmarkKey, hardware: HardwareInfo): BenchmarkRow[] {
  const rows: BenchmarkRow[] = [];

  for (const model of models) {
    let score: number | null = null;
    let sourceName = BENCHMARK_METAS[key].sourceName;
    let sourceUrl = BENCHMARK_METAS[key].sourceUrl;
    let versionTag: string | undefined;

    if (key === "gpqa") {
      const entry = AA_BENCHMARKS.models[model.id];
      if (entry && entry.modality === "text") {
        score = entry.score;
        sourceName = entry.source;
        sourceUrl = entry.aaUrl;
      }
    } else if (key === "aa-v5") {
      const idx = getIntelligenceIndex(model.id);
      if (idx && idx.version.startsWith("v5")) {
        score = idx.score;
        versionTag = idx.version;
        sourceUrl = idx.url;
      }
    } else if (key === "image-elo") {
      const entry = AA_BENCHMARKS.models[model.id];
      if (entry && entry.modality === "image") {
        score = entry.score;
        sourceName = entry.source;
        sourceUrl = entry.aaUrl;
      }
    } else if (key === "video-vbench") {
      const entry = AA_BENCHMARKS.models[model.id];
      if (entry && entry.modality === "video") {
        score = entry.score;
        sourceName = entry.source;
        sourceUrl = entry.aaUrl;
      }
    }

    if (score === null) continue;

    const quant = getDefaultQuant(model);
    const ev = evaluateModelComplete(quant.vramGB, hardware, model.paramsBillions, {
      activeParamsBillions: getActiveParamsBillions(model),
      memoryProfile: getMemoryProfile(model),
    });

    rows.push({
      model,
      id: model.id,
      name: model.name,
      providerZh: getProviderLabelZh(model.provider),
      isChinese: isChineseModel(model),
      score,
      versionTag,
      sourceName,
      sourceUrl,
      vramGB: quant.vramGB,
      quant: quant.name,
      grade: ev.grade,
      status: ev.status,
      toksPerSec: ev.toksPerSec,
    });
  }

  return rows.sort((a, b) => b.score - a.score || a.vramGB - b.vramGB);
}

/** Models that achieve the highest score at or below their VRAM footprint. */
export function computeParetoFrontier(rows: BenchmarkRow[]): BenchmarkRow[] {
  const byVram = [...rows].sort((a, b) => a.vramGB - b.vramGB || b.score - a.score);
  const frontier: BenchmarkRow[] = [];
  let bestScore = -Infinity;
  for (const row of byVram) {
    if (row.score > bestScore) {
      frontier.push(row);
      bestScore = row.score;
    }
  }
  return frontier;
}
