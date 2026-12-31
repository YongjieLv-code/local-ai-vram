export const SITE = {
  domainName: "agent2027",
  domainTld: ".cv",
  url: "https://agent2027.cv",
  title: "agent2027.cv · 本地 AI 硬件与模型测算",
  description:
    "浏览器本地自动识别显卡与 Mac 统一内存，结合 Artificial Analysis、GPQA 与 VBench 权威测评跑分，实时估算开源 AI 模型的量化显存占用、上下文开销与推理速度。",
  vramTiers: [8, 12, 16, 24, 32, 48, 64, 128] as const,
  quickPresets: [
    { label: "RTX 4060 8G", key: "gpu:RTX 4060" },
    { label: "RTX 3060 12G", key: "gpu:RTX 3060" },
    { label: "RTX 4060 Ti 16G", key: "gpu:RTX 4060 Ti 16GB" },
    { label: "RTX 4090D 24G", key: "gpu:RTX 4090D" },
    { label: "RTX 5090D 32G", key: "gpu:RTX 5090D" },
    { label: "M4 Pro 24G", key: "apple:m4 pro", ramGB: 24 },
    { label: "M4 Max 64G", key: "apple:m4 max", ramGB: 64 },
    { label: "AI MAX+ 395 96G", key: "gpu:Ryzen AI MAX+ 395" },
  ] as const,
} as const;

export type NavTabValue = "home" | "benchmarks" | "models" | "compare";

export const NAV_ITEMS: readonly { value: NavTabValue; label: string; href: string }[] = [
  { value: "home", label: "推荐", href: "/" },
  { value: "benchmarks", label: "跑分", href: "/benchmarks" },
  { value: "models", label: "模型", href: "/models" },
  { value: "compare", label: "对比", href: "/compare" },
] as const;
