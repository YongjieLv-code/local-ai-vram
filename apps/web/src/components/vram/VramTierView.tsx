"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { GlassTabs } from "@/components/liquid-glass";
import { ModelMetricsCard } from "@/components/shared/ModelMetricsCard";
import { useHardware } from "@/components/providers/HardwareProvider";
import { SITE } from "@/config/site";
import { getRecommendations, makeVramPresetHardware, type RecCat } from "@/lib/catalog";
import { REC_CATS_I18N } from "@/lib/i18n";

export function VramTierView({ vramGB }: { vramGB: number }) {
  const { lang } = useHardware();
  const zh = lang === "zh";
  const [activeCat, setActiveCat] = useState<RecCat>("text");
  const presetHw = useMemo(() => makeVramPresetHardware(vramGB), [vramGB]);
  const recs = useMemo(() => getRecommendations(presetHw, 9), [presetHw]);
  const cats = REC_CATS_I18N[lang];

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0071e3] hover:underline dark:text-[#0a84ff]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {zh ? "返回首页" : "Back Home"}
        </Link>

        <div className="flex flex-wrap gap-1.5">
          {SITE.vramTiers.map((gb) => (
            <Link
              key={gb}
              href={`/vram/${gb}gb`}
              className={`rounded-full px-3 py-1 text-xs font-medium tabular-nums transition ${
                gb === vramGB
                  ? "bg-[#1d1d1f] text-white dark:bg-[#f5f5f7] dark:text-[#1d1d1f]"
                  : "bg-black/[0.05] text-[#6e6e73] hover:text-[#1d1d1f] dark:bg-white/[0.08] dark:text-[#a1a1a6] dark:hover:text-white"
              }`}
            >
              {gb}GB
            </Link>
          ))}
        </div>
      </div>

      <section className="space-y-2.5">
        <div className="text-xs font-medium text-[#86868b]">
          {vramGB >= 64
            ? zh
              ? "大内存 / 多卡配置参考"
              : "Unified Memory / Multi-GPU Guide"
            : zh
              ? "显存容量参考"
              : "VRAM Capacity Guide"}
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-[#1d1d1f] sm:text-4xl dark:text-[#f5f5f7]">
          {zh
            ? `${vramGB} GB 显存适合运行哪些本地模型？`
            : `Best local AI models for ${vramGB} GB VRAM`}
        </h1>
        <p className="max-w-2xl text-[15px] leading-relaxed text-[#6e6e73] dark:text-[#a1a1a6]">
          {zh
            ? `按标准 Q4_K_M / 官方推荐量化测算（含 4K 基础上下文与运行时开销），以下模型可在 ${vramGB} GB 配置上稳定运行。`
            : `Estimated at default Q4_K_M / publisher quantization including 4K baseline context and runtime overhead for ${vramGB} GB memory.`}
        </p>
      </section>

      <section className="space-y-5">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <h2 className="text-xl font-semibold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
            {zh ? "推荐模型列表" : "Recommended Models"}
          </h2>
          <div className="overflow-x-auto pb-1">
            <GlassTabs<RecCat>
              aria-label={zh ? "推荐分类" : "Category"}
              size="sm"
              value={activeCat}
              onValueChange={setActiveCat}
              options={cats.map((c) => ({ value: c.key, label: c.shortTitle }))}
            />
          </div>
        </div>

        {recs[activeCat].length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recs[activeCat].map((item, idx) => (
              <ModelMetricsCard
                key={item.id}
                model={item.model}
                hardware={presetHw}
                rank={idx + 1}
              />
            ))}
          </div>
        ) : (
          <div className="apple-card rounded-3xl p-10 text-center text-sm text-[#86868b]">
            {zh
              ? `${vramGB} GB 显存在当前场景下暂无流畅/紧凑运行的推荐模型。`
              : `No models fit comfortably in this category for ${vramGB} GB.`}
          </div>
        )}
      </section>
    </div>
  );
}
