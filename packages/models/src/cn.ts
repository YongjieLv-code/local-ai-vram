import type { AIModel } from "./index";

export const PROVIDER_ZH: Record<string, string> = {
  Alibaba: "阿里云 · 通义",
  DeepSeek: "深度求索 · DeepSeek",
  Google: "Google · Gemma",
  Meta: "Meta · Llama",
  "Mistral AI": "Mistral AI",
  Microsoft: "微软 · Phi",
  "Z.ai": "智谱 · GLM",
  "Moonshot AI": "月之暗面 · Kimi",
  NVIDIA: "英伟达 · Nemotron",
  OpenAI: "OpenAI",
  "Black Forest Labs": "Black Forest Labs · FLUX",
  Tencent: "腾讯 · 混元",
  MiniMax: "稀宇 · MiniMax",
  Baidu: "百度 · 文心",
  "Liquid AI": "Liquid AI",
  IBM: "IBM · Granite",
  AllenAI: "AllenAI · OLMo",
  "Hugging Face": "Hugging Face",
  Lightricks: "Lightricks · LTX",
  Meituan: "美团 · LongCat",
  Xiaomi: "小米 · MiMo",
  OpenBMB: "面壁智能 · MiniCPM",
  Cohere: "Cohere",
  ByteDance: "字节跳动",
  "iFLYTEK": "科大讯飞",
};

export const CHINESE_PROVIDERS = new Set([
  "Alibaba",
  "DeepSeek",
  "Z.ai",
  "Moonshot AI",
  "Tencent",
  "MiniMax",
  "Baidu",
  "Meituan",
  "Xiaomi",
  "OpenBMB",
  "ByteDance",
  "iFLYTEK",
]);

export function isChineseModel(model: Pick<AIModel, "provider" | "family" | "id">): boolean {
  if (CHINESE_PROVIDERS.has(model.provider)) return true;
  return /^(qwen|deepseek|glm|kimi|hunyuan|wan|minimax|ernie|longcat|mimo|minicpm|spark|ling|hy\d)/i.test(
    model.id,
  );
}

export function getProviderLabelZh(provider: string): string {
  return PROVIDER_ZH[provider] ?? provider;
}

export const USE_CASE_ZH: Record<string, string> = {
  chat: "日常对话",
  code: "编程代码",
  reasoning: "深度推理",
  vision: "视觉理解",
  image: "AI 绘图",
  video: "AI 视频",
  edge: "端侧轻量",
  decision: "分类决策",
  agent: "智能体",
  multilingual: "多语言",
};

export const QUANT_QUALITY_ZH: Record<string, string> = {
  low: "极限压缩（精度损失较明显）",
  moderate: "中等压缩（显存紧张备选）",
  good: "甜点推荐（精度与速度平衡）",
  excellent: "高保真（接近原版表现）",
  lossless: "全精度原版（无量化损失）",
};

export const REC_CATEGORY_META_ZH = [
  {
    key: "text" as const,
    title: "综合对话与推理",
    shortTitle: "对话推理",
    subtitle: "适合日常问答、长文本处理与深度思考的旗舰主力模型",
  },
  {
    key: "code" as const,
    title: "本地代码助手",
    shortTitle: "编程代码",
    subtitle: "适合代码补全、重构与离线 IDE 搭档的编程特化模型",
  },
  {
    key: "image" as const,
    title: "本地 AI 绘图",
    shortTitle: "AI 绘图",
    subtitle: "文生图与图像编辑扩散模型（已计入编码器与激活显存）",
  },
  {
    key: "video" as const,
    title: "本地 AI 视频",
    shortTitle: "AI 视频",
    subtitle: "文生视频与图生视频模型（显存需求含帧潜空间开销）",
  },
  {
    key: "small" as const,
    title: "极速端侧小模型",
    shortTitle: "轻量端侧",
    subtitle: "5B 及以下轻量化模型，核显、轻薄本与老显卡也能飞速跑",
  },
] as const;

export function formatContextLengthZh(contextLength: number): string {
  if (!contextLength || contextLength <= 0) return "固定分辨率 / 非文本上下文";
  if (contextLength >= 1_000_000) {
    return `${(contextLength / 1_000_000).toFixed(contextLength % 1_000_000 === 0 ? 0 : 1)}M Token`;
  }
  return `${Math.round(contextLength / 1024)}K Token`;
}

export function getModelSummaryZh(model: AIModel): string {
  const provider = getProviderLabelZh(model.provider);
  const arch =
    model.architecture === "moe"
      ? `混合专家（MoE）架构，总参数 ${model.params}${model.activeParams ? `、单次激活 ${model.activeParams}` : ""}`
      : `稠密（Dense）架构，参数规模 ${model.params}`;

  const uses = model.useCase
    .map((u) => USE_CASE_ZH[u] ?? u)
    .slice(0, 3)
    .join("、");

  const extras: string[] = [];
  if (model.thinking) extras.push("支持深度思考链");
  if (model.tools) extras.push("支持函数工具调用");
  if (model.contextLength > 0) extras.push(`最高支持 ${formatContextLengthZh(model.contextLength)} 上下文`);

  const extraText = extras.length > 0 ? `，${extras.join("，")}` : "";
  return `${provider}推出的开源模型，采用${arch}，主打${uses || "通用本地推理"}${extraText}。`;
}

export interface DeploymentCommand {
  id: "ollama" | "hf-mirror" | "modelscope" | "llamacpp" | "lmstudio" | "vllm";
  label: string;
  tag: string;
  command: string;
  note: string;
}

function extractRepoId(url: string): string | null {
  const match = url.match(/huggingface\.co\/([^/]+\/[^/?#]+)/i);
  return match ? match[1] : null;
}

export function getDeploymentCommands(model: AIModel, quantName = "Q4_K_M"): DeploymentCommand[] {
  const cmds: DeploymentCommand[] = [];
  const hfRepo = extractRepoId(model.url);
  const ggufRepo = model.ggufRepo ?? hfRepo;

  if (model.ollamaId) {
    cmds.push({
      id: "ollama",
      label: "Ollama 一键运行",
      tag: "新手首选",
      command: `ollama run ${model.ollamaId}`,
      note: "安装 Ollama 后直接在终端执行，自动下载权重并进入对话。",
    });
  }

  if (hfRepo) {
    cmds.push({
      id: "hf-mirror",
      label: "HF-Mirror 国内加速下载",
      tag: "国内直连",
      command: `HF_ENDPOINT=https://hf-mirror.com huggingface-cli download ${ggufRepo ?? hfRepo} --local-dir ./models/${model.id}`,
      note: "使用国内 HuggingFace 镜像站拉取权重，无需代理即可满速下载。",
    });

    cmds.push({
      id: "modelscope",
      label: "魔搭 ModelScope 拉取",
      tag: "国内生态",
      command: `modelscope download --model ${hfRepo} --local_dir ./models/${model.id}`,
      note: "先执行 pip install modelscope；若仓库名略有差异可在 modelscope.cn 搜索模型名。",
    });
  }

  if (ggufRepo && model.memoryProfile !== "diffusion") {
    cmds.push({
      id: "llamacpp",
      label: "llama.cpp 直接运行",
      tag: "极客调优",
      command: `HF_ENDPOINT=https://hf-mirror.com llama-cli -hf ${ggufRepo}:${quantName} -ngl 99 -c 8192`,
      note: "-ngl 99 表示尽可能将全部层卸载到 GPU 显存，可按需调整上下文 -c。",
    });
  }

  if (model.lmStudioId) {
    cmds.push({
      id: "lmstudio",
      label: "LM Studio CLI",
      tag: "桌面图形化",
      command: `lms get ${model.lmStudioId}`,
      note: "配合 LM Studio 桌面客户端使用，提供可视化参数与本地 OpenAI 接口。",
    });
  }

  if (hfRepo && model.memoryProfile !== "diffusion") {
    cmds.push({
      id: "vllm",
      label: "vLLM 服务部署",
      tag: "高并发服务",
      command: `HF_ENDPOINT=https://hf-mirror.com vllm serve ${hfRepo} --max-model-len 8192 --gpu-memory-utilization 0.9`,
      note: "适合 Linux + NVIDIA 显卡提供多并发 OpenAI 兼容 API 服务。",
    });
  }

  return cmds;
}
