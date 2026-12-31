"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { models } from "@vramlens/models";
import { evaluateModelComplete } from "@vramlens/compatibility";
import { GlassTabs } from "@/components/liquid-glass";
import { HardwareBanner } from "@/components/shared/HardwareBanner";
import { ModelMetricsCard } from "@/components/shared/ModelMetricsCard";
import { HomeBenchmarkPreview } from "@/components/benchmarks/HomeBenchmarkPreview";
import { useHardware } from "@/components/providers/HardwareProvider";
import { SITE } from "@/config/site";
import { getRecommendations, recommendationModels, type RecCat } from "@/lib/catalog";
import { REC_CATS_I18N } from "@/lib/i18n";

export function HomeView() {
  const { hardware, lang } = useHardware();
  const [activeCat, setActiveCat] = useState<RecCat>("text");
  const zh = lang === "zh";

  const recommendations = useMemo(() => getRecommendations(hardware, 6), [hardware]);

  const runnableStats = useMemo(() => {
    let smooth = 0;
    let tight = 0;
    const total = recommendationModels.length;
    for (const m of recommendationModels) {
      const ev = evaluateModelComplete(m.vramGB, hardware, m.params, {
        activeParamsBillions: m.activeParams,
        memoryProfile: m.memoryProfile,
      });
      if (ev.status === "can-run") smooth++;
      else if (ev.status === "tight") tight++;
    }
    return { smooth, tight, total };
  }, [hardware]);

  const cats = REC_CATS_I18N[lang];
  const activeMeta = cats.find((c) => c.key === activeCat) ?? cats[0]!;
  const activePicks = recommendations[activeCat];

  const vramNotesZh: Record<number, string> = {
    8: "入门 · 7B–9B",
    12: "主流 · 14B",
    16: "进阶 · 24B–32B",
    24: "旗舰单卡 · 32B / 绘图",
    32: "高阶单卡 · 70B 量化",
    48: "工作站 / 双卡",
    64: "Mac 大内存 · MoE",
    128: "全能大参数",
  };
  const vramNotesEn: Record<number, string> = {
    8: "Entry · 7B–9B",
    12: "Mainstream · 14B",
    16: "Sweet spot · 24B–32B",
    24: "Flagship · 32B / Image",
    32: "High-end · 70B quant",
    48: "Workstation / Dual GPU",
    64: "Unified RAM · MoE",
    128: "Large-scale Local AI",
  };

  return (
    <div className="space-y-14">
      {/* Pure Apple Hero (No orphan character wrapping on any viewport) */}
      <section className="space-y-3.5 text-center">
        <h1 className="mx-auto max-w-4xl text-balance text-3xl font-semibold leading-[1.2] tracking-tight text-[#1d1d1f] sm:text-[42px] dark:text-[#f5f5f7]">
          {zh ? (
            <>
              <span className="inline-block">你的设备，</span>
              <span className="inline-block">适合跑哪些本地模型？</span>
            </>
          ) : (
            "What local AI models can your device run?"
          )}
        </h1>
        <p className="mx-auto max-w-2xl text-balance text-[15px] leading-relaxed text-[#6e6e73] sm:text-[17px] dark:text-[#a1a1a6]">
          {zh
            ? "自动识别显卡与 Mac 内存，结合公开测评跑分，即时测算量化显存、上下文开销与生成速度。"
            : "Detect your GPU or Mac unified memory automatically. Estimate quantized VRAM, KV cache, and tokens/sec alongside public leaderboard scores."}
        </p>
      </section>

      <HardwareBanner />

      <section className="apple-card grid grid-cols-3 divide-x divide-black/[0.06] rounded-3xl py-5 text-center dark:divide-white/[0.08]">
        <div>
          <div className="text-2xl font-semibold tabular-nums text-[#1d1d1f] sm:text-3xl dark:text-[#f5f5f7]">
            {runnableStats.smooth}
          </div>
          <div className="mt-1 text-xs text-[#86868b]">
            {zh ? "可流畅运行" : "Runs comfortably"}
          </div>
        </div>
        <div>
          <div className="text-2xl font-semibold tabular-nums text-[#1d1d1f] sm:text-3xl dark:text-[#f5f5f7]">
            {runnableStats.tight}
          </div>
          <div className="mt-1 text-xs text-[#86868b]">
            {zh ? "显存紧凑可用" : "Tight fit"}
          </div>
        </div>
        <div>
          <div className="text-2xl font-semibold tabular-nums text-[#1d1d1f] sm:text-3xl dark:text-[#f5f5f7]">
            {models.length}
          </div>
          <div className="mt-1 text-xs text-[#86868b]">
            {zh ? "已收录开源模型" : "Open-weight models"}
          </div>
        </div>
      </section>

      <section className="space-y-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
              {zh ? "分场景最佳推荐" : "Best Picks by Use Case"}
            </h2>
            <p className="mt-1 text-[13px] text-[#6e6e73] dark:text-[#a1a1a6]">
              {activeMeta.subtitle}
            </p>
          </div>

          <div className="overflow-x-auto pb-1">
            <GlassTabs<RecCat>
              aria-label={zh ? "应用场景" : "Use cases"}
              size="sm"
              value={activeCat}
              onValueChange={setActiveCat}
              options={cats.map((cat) => ({
                value: cat.key,
                label: cat.shortTitle,
              }))}
            />
          </div>
        </div>

        {activePicks.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {activePicks.map((item, idx) => (
              <ModelMetricsCard
                key={item.id}
                model={item.model}
                hardware={hardware}
                rank={idx + 1}
              />
            ))}
          </div>
        ) : (
          <div className="apple-card rounded-3xl p-10 text-center">
            <p className="text-sm font-medium text-[#1d1d1f] dark:text-[#f5f5f7]">
              {zh
                ? "当前显存在该场景下暂无推荐的主力模型"
                : "No flagship picks fit cleanly in this category for your current memory."}
            </p>
            <p className="mt-1 text-xs text-[#86868b]">
              {zh
                ? "可拖动上方显存滑块模拟更高配置，或切换至「轻量端侧」。"
                : "Slide the VRAM bar above to simulate an upgrade, or switch to Tiny ≤5B."}
            </p>
          </div>
        )}

        <div className="text-center">
          <Link
            href="/models"
            className="text-sm font-medium text-[#0071e3] transition hover:underline dark:text-[#0a84ff]"
          >
            {zh ? `查看全部 ${models.length} 款开源模型 →` : `Browse all ${models.length} open models →`}
          </Link>
        </div>
      </section>

      <HomeBenchmarkPreview />

      <section className="space-y-5">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
              {zh ? "按显存容量速查" : "Browse by VRAM Tier"}
            </h2>
            <p className="mt-1 text-[13px] text-[#6e6e73] dark:text-[#a1a1a6]">
              {zh
                ? "快速查看常见装机显存与统一内存档位的最佳模型清单"
                : "Quickly inspect the best local models for common VRAM and unified memory tiers"}
            </p>
          </div>
          <Link
            href="/compare"
            className="text-[13px] font-medium text-[#0071e3] hover:underline dark:text-[#0a84ff]"
          >
            {zh ? "硬件横向对比 →" : "Compare hardware →"}
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {SITE.vramTiers.map((gb) => (
            <Link
              key={gb}
              href={`/vram/${gb}gb`}
              className="apple-card apple-card-interactive rounded-2xl p-5"
            >
              <div className="text-2xl font-semibold tabular-nums text-[#1d1d1f] dark:text-[#f5f5f7]">
                {gb} GB
              </div>
              <div className="mt-1 text-xs text-[#86868b]">
                {zh ? vramNotesZh[gb] : vramNotesEn[gb]}
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
