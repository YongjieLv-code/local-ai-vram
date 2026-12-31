"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import {
  models,
  getActiveParamsBillions,
  getMemoryProfile,
  getProviderLabelZh,
  isChineseModel,
  matchesUseCategory,
} from "@vramlens/models";
import { evaluateModelComplete } from "@vramlens/compatibility";
import { GlassTabs } from "@/components/liquid-glass";
import { Switch } from "@/components/liquid-glass/controls/Switch";
import { HardwareBanner } from "@/components/shared/HardwareBanner";
import { ModelMetricsCard } from "@/components/shared/ModelMetricsCard";
import { useHardware } from "@/components/providers/HardwareProvider";
import { getDefaultQuant, getModelDownloads } from "@/lib/catalog";

type CatFilter = "all" | "text" | "code" | "image" | "video" | "small";
type SortMode = "score" | "vram-asc" | "params-asc" | "params-desc" | "downloads";

export function ModelsView() {
  const { hardware, theme, lang } = useHardware();
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<CatFilter>("all");
  const [onlyRunnable, setOnlyRunnable] = useState(false);
  const [onlyChinese, setOnlyChinese] = useState(false);
  const [onlyThinking, setOnlyThinking] = useState(false);
  const [sortBy, setSortBy] = useState<SortMode>("score");
  const zh = lang === "zh";

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    const evaluated = models
      .filter((m) => {
        if (cat !== "all" && !matchesUseCategory(m.useCase, m.paramsBillions, cat)) return false;
        if (onlyChinese && !isChineseModel(m)) return false;
        if (onlyThinking && !m.thinking) return false;
        if (q) {
          const hay = `${m.name} ${m.id} ${m.provider} ${getProviderLabelZh(m.provider)} ${m.family} ${m.params}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .map((m) => {
        const quant = getDefaultQuant(m);
        const ev = evaluateModelComplete(quant.vramGB, hardware, m.paramsBillions, {
          activeParamsBillions: getActiveParamsBillions(m),
          memoryProfile: getMemoryProfile(m),
        });
        return { model: m, quant, ev, downloads: getModelDownloads(m.id) };
      })
      .filter((item) => {
        if (!onlyRunnable) return true;
        return item.ev.status === "can-run" || item.ev.status === "tight";
      });

    evaluated.sort((a, b) => {
      if (sortBy === "score") {
        if (b.ev.score !== a.ev.score) return b.ev.score - a.ev.score;
        return b.downloads - a.downloads;
      }
      if (sortBy === "params-asc") return a.model.paramsBillions - b.model.paramsBillions;
      if (sortBy === "params-desc") return b.model.paramsBillions - a.model.paramsBillions;
      if (sortBy === "vram-asc") return a.quant.vramGB - b.quant.vramGB;
      return b.downloads - a.downloads;
    });

    return evaluated;
  }, [hardware, query, cat, onlyRunnable, onlyChinese, onlyThinking, sortBy]);

  const accent = theme === "dark" ? "#0a84ff" : "#0071e3";

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight text-[#1d1d1f] sm:text-4xl dark:text-[#f5f5f7]">
          {zh ? "开源模型库" : "Open-Weight Models"}
        </h1>
        <p className="text-[15px] text-[#6e6e73] dark:text-[#a1a1a6]">
          {zh
            ? `按当前硬件实时评估全部 ${models.length} 款开源模型的显存、评级与生成速度。`
            : `Real-time VRAM, grade, and speed estimates across all ${models.length} curated open-weight models.`}
        </p>
      </div>

      <HardwareBanner compact />

      <div className="apple-card space-y-5 rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="overflow-x-auto pb-1">
            <GlassTabs<CatFilter>
              aria-label={zh ? "模型类别" : "Model category"}
              size="sm"
              value={cat}
              onValueChange={setCat}
              options={[
                { value: "all", label: zh ? "全部" : "All" },
                { value: "text", label: zh ? "对话推理" : "Chat" },
                { value: "code", label: zh ? "编程" : "Code" },
                { value: "image", label: zh ? "绘图" : "Image" },
                { value: "video", label: zh ? "视频" : "Video" },
                { value: "small", label: zh ? "≤5B 轻量" : "Tiny ≤5B" },
              ]}
            />
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:w-60">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868b]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={zh ? "搜索模型名或厂商..." : "Filter by name or provider..."}
                className="h-9 w-full rounded-xl bg-[#f5f5f7] pl-9 pr-3 text-[13px] text-[#1d1d1f] outline-none placeholder:text-[#86868b] focus:ring-2 focus:ring-[#0071e3]/35 dark:bg-[#2c2c2e] dark:text-[#f5f5f7]"
              />
            </div>

            <select
              aria-label={zh ? "排序方式" : "Sort by"}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortMode)}
              className="h-9 cursor-pointer rounded-xl bg-[#f5f5f7] px-3 text-[13px] font-medium text-[#1d1d1f] outline-none focus:ring-2 focus:ring-[#0071e3]/35 dark:bg-[#2c2c2e] dark:text-[#f5f5f7]"
            >
              <option value="score">{zh ? "按适配评分" : "Best Fit"}</option>
              <option value="vram-asc">{zh ? "显存从小到大" : "VRAM: Low to High"}</option>
              <option value="params-asc">{zh ? "参数从小到大" : "Params: Small to Large"}</option>
              <option value="params-desc">{zh ? "参数从大到小" : "Params: Large to Small"}</option>
              <option value="downloads">{zh ? "按社区热度" : "Most Popular"}</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-black/[0.06] pt-4 dark:border-white/[0.08]">
          <div className="flex flex-wrap items-center gap-6">
            <Switch
              size="sm"
              theme={theme}
              color={accent}
              checked={onlyRunnable}
              onChange={setOnlyRunnable}
              label={zh ? "仅看可运行" : "Fits device only"}
            />
            <Switch
              size="sm"
              theme={theme}
              color={accent}
              checked={onlyChinese}
              onChange={setOnlyChinese}
              label={zh ? "国产开源" : "Chinese Labs"}
            />
            <Switch
              size="sm"
              theme={theme}
              color={accent}
              checked={onlyThinking}
              onChange={setOnlyThinking}
              label={zh ? "深度思考" : "Thinking"}
            />
          </div>

          <span className="text-xs tabular-nums text-[#86868b]">
            {filtered.length} / {models.length}
          </span>
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map(({ model }) => (
            <ModelMetricsCard key={model.id} model={model} hardware={hardware} />
          ))}
        </div>
      ) : (
        <div className="apple-card rounded-3xl p-12 text-center text-sm text-[#86868b]">
          {zh ? "没有符合当前条件的模型，尝试放宽筛选或清空关键词。" : "No models match the active filters."}
        </div>
      )}
    </div>
  );
}
