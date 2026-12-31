import {
  formatContextLengthZh,
  getModelSummaryZh,
  getProviderLabelZh,
  QUANT_QUALITY_ZH,
  USE_CASE_ZH,
  type AIModel,
} from "@vramlens/models";
import type { Grade, ModelStatus } from "@vramlens/compatibility";
import type { DeviceListing, RecCat } from "@/lib/catalog";
import type { NavTabValue } from "@/config/site";
import type { LeaderboardCategory } from "@/lib/leaderboards";

export type Lang = "zh" | "en";

export const NAV_LABELS: Record<Lang, Record<NavTabValue, string>> = {
  zh: { home: "推荐", benchmarks: "跑分", models: "模型", compare: "对比" },
  en: { home: "Picks", benchmarks: "Benchmarks", models: "Models", compare: "Compare" },
};

export const GRADE_LABELS: Record<Lang, Record<Grade, string>> = {
  zh: {
    S: "极速流畅",
    A: "流畅运行",
    B: "良好可用",
    C: "勉强够用",
    D: "明显降速",
    F: "显存不足",
    "?": "未知硬件",
  },
  en: {
    S: "Runs great",
    A: "Runs well",
    B: "Decent",
    C: "Tight fit",
    D: "Barely runs",
    F: "Too heavy",
    "?": "Unknown",
  },
};

export const STATUS_META: Record<Lang, Record<ModelStatus, { label: string; hint: string }>> = {
  zh: {
    "can-run": { label: "流畅运行", hint: "模型权重与推理缓冲可完整放入显存/统一内存" },
    tight: { label: "显存紧凑", hint: "可以运行，但建议控制上下文长度或关闭占显存应用" },
    "can-run-slow": { label: "内存卸载", hint: "超出独显显存，需借用系统内存分担，生成速度会明显下降" },
    "cannot-run": { label: "无法运行", hint: "显存与可用内存均不足，建议尝试更低量化精度或更小参数模型" },
    unknown: { label: "待检测", hint: "请允许检测或手动选择显卡与内存参数" },
  },
  en: {
    "can-run": { label: "Comfortable", hint: "Weights and inference cache fit cleanly inside VRAM / unified memory." },
    tight: { label: "Tight fit", hint: "Fits in memory, though long context windows or background apps may push limits." },
    "can-run-slow": { label: "CPU offload", hint: "Exceeds GPU VRAM and spills into system RAM, significantly reducing tokens/sec." },
    "cannot-run": { label: "Insufficient", hint: "Not enough VRAM or usable memory. Try a lower quantization or smaller model." },
    unknown: { label: "Unknown", hint: "Allow browser detection or select your GPU / Mac manually." },
  },
};

export const REC_CATS_I18N: Record<
  Lang,
  readonly { key: RecCat; shortTitle: string; subtitle: string }[]
> = {
  zh: [
    { key: "text", shortTitle: "对话推理", subtitle: "适合日常问答、长文本处理与深度思考的旗舰主力模型" },
    { key: "code", shortTitle: "编程代码", subtitle: "适合代码补全、重构与离线 IDE 搭档的编程特化模型" },
    { key: "image", shortTitle: "AI 绘图", subtitle: "文生图与图像编辑扩散模型（已计入编码器与激活显存）" },
    { key: "video", shortTitle: "AI 视频", subtitle: "文生视频与图生视频模型（显存需求含帧潜空间开销）" },
    { key: "small", shortTitle: "轻量端侧", subtitle: "5B 及以下轻量化模型，核显、轻薄本与老显卡也能飞速跑" },
  ],
  en: [
    { key: "text", shortTitle: "Chat", subtitle: "Top open LLMs for daily chat, long context, and deep reasoning" },
    { key: "code", shortTitle: "Coding", subtitle: "Specialized models for code generation, refactoring, and local IDE workflows" },
    { key: "image", shortTitle: "Image", subtitle: "Local diffusion models (includes text encoder, VAE, and activation memory)" },
    { key: "video", shortTitle: "Video", subtitle: "Text-to-video and image-to-video models (includes frame latent memory)" },
    { key: "small", shortTitle: "Tiny ≤5B", subtitle: "Compact on-device models that fly on laptops, iGPUs, and older GPUs" },
  ],
};

export const QUANT_QUALITY_EN: Record<string, string> = {
  low: "Aggressive compression (noticeable quality loss)",
  moderate: "Moderate compression (good when VRAM is tight)",
  good: "Sweet spot (balanced quality and speed)",
  excellent: "High fidelity (near original quality)",
  lossless: "Full precision (no quantization loss)",
};

export const USE_CASE_EN: Record<string, string> = {
  chat: "Chat",
  code: "Coding",
  reasoning: "Reasoning",
  vision: "Vision",
  image: "Image Gen",
  video: "Video Gen",
  edge: "On-Device",
  decision: "Decision",
  agent: "Agent",
  multilingual: "Multilingual",
};

export const LB_CATEGORIES_I18N: Record<Lang, { value: LeaderboardCategory; label: string }[]> = {
  zh: [
    { value: "all", label: "全部榜单" },
    { value: "overall", label: "综合能力" },
    { value: "coding", label: "编程工程" },
    { value: "reasoning", label: "科学推理" },
    { value: "multimodal", label: "绘图与视频" },
  ],
  en: [
    { value: "all", label: "All Boards" },
    { value: "overall", label: "Overall" },
    { value: "coding", label: "Coding" },
    { value: "reasoning", label: "Reasoning" },
    { value: "multimodal", label: "Image & Video" },
  ],
};

export function getProviderLabel(provider: string, lang: Lang): string {
  return lang === "zh" ? getProviderLabelZh(provider) : provider;
}

export function getModelSummary(model: AIModel, lang: Lang): string {
  return lang === "zh" ? getModelSummaryZh(model) : model.description;
}

export function getQuantQualityLabel(quality: string, lang: Lang): string {
  return lang === "zh"
    ? (QUANT_QUALITY_ZH[quality] ?? quality)
    : (QUANT_QUALITY_EN[quality] ?? quality);
}

export function getUseCaseLabel(useCase: string, lang: Lang): string {
  return lang === "zh" ? (USE_CASE_ZH[useCase] ?? useCase) : (USE_CASE_EN[useCase] ?? useCase);
}

export function formatContextLen(contextLength: number, lang: Lang): string {
  if (lang === "zh") return formatContextLengthZh(contextLength);
  if (!contextLength || contextLength <= 0) return "Fixed / non-text";
  if (contextLength >= 1_000_000) {
    return `${(contextLength / 1_000_000).toFixed(contextLength % 1_000_000 === 0 ? 0 : 1)}M tokens`;
  }
  return `${Math.round(contextLength / 1024)}K tokens`;
}

export function formatDeviceMemory(d: Pick<DeviceListing, "memoryGB" | "memoryKind">, lang: Lang): string {
  if (lang === "en") {
    if (d.memoryKind === "unified" && d.memoryGB == null) return "Shared RAM";
    if (d.memoryGB == null) return "Unknown";
    if (d.memoryKind === "vram") return `${d.memoryGB} GB VRAM`;
    if (d.memoryKind === "unified") return `${d.memoryGB} GB Unified`;
    return `${d.memoryGB} GB RAM`;
  }
  if (d.memoryKind === "unified" && d.memoryGB == null) return "共享系统内存";
  if (d.memoryGB == null) return "内存未知";
  if (d.memoryKind === "vram") return `${d.memoryGB} GB 显存`;
  if (d.memoryKind === "unified") return `${d.memoryGB} GB 统一内存`;
  return `${d.memoryGB} GB 内存`;
}
