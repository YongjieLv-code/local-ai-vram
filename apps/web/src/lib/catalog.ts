import {
  models,
  getActiveParamsBillions,
  getMemoryProfile,
  getLineageCurrent,
  getIntelligenceIndex,
  modelQuality,
  publishedQuant,
  getAaBenchmark,
  formatBenchmarkScore,
  matchesUseCategory,
  type AIModel,
  type MemoryProfile,
} from "@vramlens/models";
import hfStatsRaw from "@vramlens/models/hf-stats.json";
import {
  APPLE_DB,
  DEVICE_CATEGORY_ORDER,
  GPU_DB,
  MOBILE_GPU_DB,
  SBC_DB,
  evaluateModelComplete,
  getGPUCategory,
  type Grade,
  type HardwareInfo,
  type ModelStatus,
} from "@vramlens/compatibility";
import { getAllDeviceSlugs, type DeviceSlugEntry } from "@vramlens/compatibility/device-slugs";

export const REC_CAT_KEYS = ["text", "code", "image", "video", "small"] as const;
export type RecCat = (typeof REC_CAT_KEYS)[number];

const EDITORIAL: Record<RecCat, string[]> = {
  text: [
    "qwen3.6-35b-a3b", "qwen3.8-27b", "minimax-m3", "kimi-k3.1-pro", "kimi-k3", "agents-a1", "longcat-2.0",
    "gemma4-26b-a4b-it", "gpt-oss-20b", "gemma4-31b-it", "mistral-small-4-119b", "hy3",
    "glm-4.5-air", "qwen3-32b", "devstral-small-2-24b", "glm-5.4", "glm-5.3", "qwen3-coder-480b",
    "deepseek-r1-14b", "phi-4-14b", "qwen3-14b", "qwen3-8b", "qwen3.5-9b",
    "qwen2.5-coder-7b", "deepseek-r1-32b",
  ],
  code: [
    "qwen3-coder-30b", "qwen3-coder-480b", "qwen2.5-coder-32b", "devstral-small-2-24b",
    "qwen3.6-35b-a3b", "deepseek-r1-32b", "qwen2.5-coder-7b", "qwen2.5-coder-1.5b",
  ],
  image: [
    "qwen-image-2.1", "flux2-dev", "minimax-h3-image", "krea-2-turbo", "ideogram-4.6-dev", "flux3-image-klein",
    "qwen-image-2.1-turbo", "ideogram-4", "qwen-image-2512",
    "hunyuan-image-3-instruct", "z-image-turbo", "ernie-image-turbo", "flux2-klein-9b",
    "glm-image", "longcat-image", "moss-image-sft", "flux2-klein-4b", "hunyuan-image-3",
  ],
  video: [
    "minimax-h3", "ltx-2.5", "ltx-2.3", "wan2.2-t2v-a14b", "hunyuan-video-1.5",
    "wan2.2-ti2v-5b", "wan2.1-t2v-1.3b",
  ],
  small: [
    "gemma4-e2b-it", "ministral-3-3b", "qwen3.5-4b", "spark-x2.6-4b", "qwen3.5-2b", "smollm3-3b",
    "phi-4-mini-reasoning", "lfm3-1.7b", "llama3.2-3b", "gemma3-1b",
    "qwen3.5-0.8b", "llama3.2-1b",
  ],
};

export interface RecRawModel {
  id: string;
  name: string;
  model: AIModel;
  uses: string[];
  params: number;
  activeParams: number;
  memoryProfile: MemoryProfile;
  provider: string;
  release: string;
  downloads: number;
  featured: boolean;
  quality: number;
  vramGB: number;
  quant: string;
  aaLabel: string;
}

export interface RecModel extends RecRawModel {
  grade: Grade;
  status: ModelStatus;
  score: number;
  toks: number;
  memPct: number | null;
}

export type Recommendations = Record<RecCat, RecModel[]>;

const hfStats = hfStatsRaw as Record<string, { downloads: number; likes: number }>;
const currentLineage = getLineageCurrent(models);

export function defaultQuantIndex(model: AIModel): number {
  return Math.max(0, model.quants.findIndex((q) => q.name === "Q4_K_M"));
}

export function getDefaultQuant(model: AIModel) {
  return publishedQuant(model) ?? model.quants[defaultQuantIndex(model)] ?? model.quants[0]!;
}

export function getModelDownloads(modelId: string): number {
  return hfStats[modelId]?.downloads ?? 0;
}

export function getModelBenchmarkBadge(model: AIModel): string {
  const index = getIntelligenceIndex(model.id);
  if (index) return `AA ${index.score}`;
  const benchmark = getAaBenchmark(model.id);
  if (benchmark) return `${formatBenchmarkScore(benchmark)} ${benchmark.badge}`;
  return "";
}

export const recommendationModels: RecRawModel[] = models
  .filter((m) => !m.lineage || currentLineage.get(m.lineage)?.id === m.id)
  .sort((a, b) => a.paramsBillions - b.paramsBillions)
  .map((m) => {
    const quant = getDefaultQuant(m);
    return {
      id: m.id,
      name: m.name,
      model: m,
      uses: m.useCase,
      params: m.paramsBillions,
      activeParams: getActiveParamsBillions(m),
      memoryProfile: getMemoryProfile(m),
      provider: m.provider,
      release: m.releaseDate ?? "",
      downloads: getModelDownloads(m.id),
      featured: Boolean(m.featured),
      quality: Math.round(modelQuality(m) * 10) / 10,
      vramGB: quant.vramGB,
      quant: quant.name,
      aaLabel: getModelBenchmarkBadge(m),
    };
  });

function monthsSince(release: string): number {
  if (!release) return 48;
  const [y, m] = release.split("-").map(Number);
  if (!y) return 48;
  const now = new Date();
  return (now.getFullYear() - y) * 12 + (now.getMonth() + 1 - (m || 1));
}

function qualityScore(m: RecModel, cat: RecCat): number {
  const idx = EDITORIAL[cat].indexOf(m.id);
  const editorial = idx === -1 ? 0 : Math.max(6, 30 - idx * 3);
  const pop = Math.max(0, Math.min(10, (Math.log10(m.downloads + 1) - 3) * 3));
  const feat = m.featured ? 8 : 0;
  if (cat !== "image" && cat !== "video") return m.quality + (editorial + pop + feat) * 0.15;
  const params = Math.min(20, Math.log2(m.params + 1) * 3.2);
  const recency = Math.max(0, 15 - monthsSince(m.release) * 0.4);
  return editorial + params + recency + pop + feat;
}

function recScore(m: RecModel, cat: RecCat, usage: Record<string, number>): number {
  const fitFactor = m.status === "can-run" ? 1 : 0.6;
  const speedFactor =
    m.toks >= 30 ? 1 : m.toks >= 15 ? 0.9 : m.toks >= 8 ? 0.78 : m.toks >= 4 ? 0.6 : 0.45;
  const reusePenalty = (usage[m.id] || 0) * 10;
  return qualityScore(m, cat) * fitFactor * speedFactor + m.score * 0.15 - reusePenalty;
}

export function getRecommendations(hardware: HardwareInfo, limitPerCategory = 4): Recommendations {
  const cards: RecModel[] = recommendationModels.map((model) => {
    const ev = evaluateModelComplete(model.vramGB, hardware, model.params, {
      activeParamsBillions: model.activeParams,
      memoryProfile: model.memoryProfile,
    });
    return { ...model, grade: ev.grade, status: ev.status, score: ev.score, toks: ev.toksPerSec ?? 0, memPct: ev.memPct };
  });

  const usage: Record<string, number> = {};
  const groups: Recommendations = { text: [], code: [], image: [], video: [], small: [] };

  for (const key of REC_CAT_KEYS) {
    const pool = cards.filter((m) => {
      if (m.status !== "can-run" && m.status !== "tight") return false;
      return matchesUseCategory(m.uses, m.params, key);
    });
    const picks = pool
      .map((model) => ({ model, rank: recScore(model, key, usage) }))
      .sort((a, b) => b.rank - a.rank)
      .slice(0, limitPerCategory)
      .map(({ model }) => model);

    groups[key] = picks;
    for (const pick of picks) usage[pick.id] = (usage[pick.id] || 0) + 1;
  }
  return groups;
}

// ── Device Catalog Helpers ────────────────────────────────

export interface DeviceListing extends DeviceSlugEntry {
  category: string;
  categoryZh: string;
  memoryGB: number | null;
  memoryKind: "vram" | "unified" | "ram";
  bandwidth: number;
}

export const CATEGORY_ZH: Record<string, string> = {
  "Apple Silicon": "Apple Silicon（统一内存）",
  "NVIDIA RTX 50": "NVIDIA RTX 50 系列",
  "NVIDIA RTX 40": "NVIDIA RTX 40 系列",
  "NVIDIA RTX 30": "NVIDIA RTX 30 系列",
  "NVIDIA RTX 20": "NVIDIA RTX 20 系列",
  "NVIDIA GTX 16": "NVIDIA GTX 16 系列",
  "NVIDIA GTX 10": "NVIDIA GTX 10 系列",
  "NVIDIA GTX 9": "NVIDIA GTX 9 系列",
  "NVIDIA Pro": "NVIDIA 专业工作站卡",
  "NVIDIA Datacenter": "NVIDIA 数据中心算力卡",
  "AMD RX 9000": "AMD Radeon RX 9000 系列",
  "AMD Pro": "AMD Radeon Pro 专业卡",
  "AMD RX 7000": "AMD Radeon RX 7000 系列",
  "AMD RX 6000": "AMD Radeon RX 6000 系列",
  "AMD RX 5000": "AMD Radeon RX 5000 系列",
  "AMD Older": "AMD 经典独显",
  "AMD Integrated": "AMD 锐龙核显 / APU",
  "Intel Arc": "Intel 锐炫 Arc 独显",
  "Intel Integrated": "Intel 核显",
  Mobile: "手机与平板芯片",
  "SBC / Embedded": "开发板 / 嵌入式（Jetson 等）",
};

function toDeviceListing(entry: DeviceSlugEntry): DeviceListing {
  if (entry.key.startsWith("apple:")) {
    const data = APPLE_DB[entry.key.slice(6)];
    return {
      ...entry,
      category: "Apple Silicon",
      categoryZh: CATEGORY_ZH["Apple Silicon"],
      memoryGB: data?.ram ?? null,
      memoryKind: "unified",
      bandwidth: data?.bw ?? 0,
    };
  }
  if (entry.key.startsWith("gpu:")) {
    const name = entry.key.slice(4);
    const data = GPU_DB[name];
    const category = getGPUCategory(name);
    const shared = data?.vram === 0;
    return {
      ...entry,
      category,
      categoryZh: CATEGORY_ZH[category] ?? category,
      memoryGB: shared ? null : (data?.vram ?? null),
      memoryKind: shared ? "unified" : "vram",
      bandwidth: data?.bw ?? 0,
    };
  }
  if (entry.key.startsWith("mobile:")) {
    const data = MOBILE_GPU_DB[entry.key.slice(7)];
    return {
      ...entry,
      category: "Mobile",
      categoryZh: CATEGORY_ZH.Mobile,
      memoryGB: data?.ram ?? null,
      memoryKind: "ram",
      bandwidth: data?.bw ?? 0,
    };
  }
  const data = SBC_DB[entry.key.slice(4)];
  return {
    ...entry,
    category: "SBC / Embedded",
    categoryZh: CATEGORY_ZH["SBC / Embedded"],
    memoryGB: data?.ram ?? null,
    memoryKind: data?.vendor === "nvidia" ? "unified" : "ram",
    bandwidth: data?.bw ?? 0,
  };
}

let cachedDevices: DeviceListing[] | null = null;
export function getDeviceListings(): DeviceListing[] {
  if (!cachedDevices) {
    const order = new Map(DEVICE_CATEGORY_ORDER.map((c, idx) => [c, idx]));
    cachedDevices = getAllDeviceSlugs()
      .map(toDeviceListing)
      .sort((a, b) => {
        const oa = order.get(a.category) ?? 999;
        const ob = order.get(b.category) ?? 999;
        if (oa !== ob) return oa - ob;
        return (b.memoryGB ?? 0) - (a.memoryGB ?? 0) || b.bandwidth - a.bandwidth;
      });
  }
  return cachedDevices;
}

export function formatDeviceMemoryZh(d: Pick<DeviceListing, "memoryGB" | "memoryKind">): string {
  if (d.memoryKind === "unified" && d.memoryGB == null) return "共享系统内存";
  if (d.memoryGB == null) return "内存未知";
  if (d.memoryKind === "vram") return `${d.memoryGB} GB 显存`;
  if (d.memoryKind === "unified") return `${d.memoryGB} GB 统一内存`;
  return `${d.memoryGB} GB 内存`;
}

export function makeVramPresetHardware(vramGB: number): HardwareInfo {
  const bwMap: Record<number, number> = {
    8: 272,
    12: 504,
    16: 672,
    24: 1008,
    32: 1792,
    48: 864,
    64: 546,
    128: 546,
  };
  const unified = vramGB >= 64;
  return {
    gpuRenderer: null,
    gpuVendor: null,
    gpuCores: null,
    ramGB: vramGB,
    estimatedVRAM: unified ? null : vramGB,
    memoryBandwidth: bwMap[vramGB] ?? 448,
    systemRAM: unified ? null : Math.max(32, vramGB * 2),
    deviceMemoryRaw: null,
    webgpu: true,
    webgpuDevice: null,
    webgpuArch: null,
    isAppleSilicon: unified,
    isUnifiedMemory: false,
    isSbc: false,
    gpuCount: 1,
    totalUsableRAM: vramGB,
    platform: null,
    cpuBenchmark: null,
    isMobile: false,
    deviceName: unified ? `${vramGB} GB 统一内存配置` : `${vramGB} GB 独显配置`,
  };
}
