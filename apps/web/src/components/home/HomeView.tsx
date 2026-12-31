"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { models, REC_CATEGORY_META_ZH } from "@vramlens/models";
import { evaluateModelComplete } from "@vramlens/compatibility";
import { GlassTabs } from "@/components/liquid-glass";
import { HardwareBanner } from "@/components/shared/HardwareBanner";
import { ModelMetricsCard } from "@/components/shared/ModelMetricsCard";
import { HomeBenchmarkPreview } from "@/components/benchmarks/HomeBenchmarkPreview";
import { useHardware } from "@/components/providers/HardwareProvider";
import { SITE } from "@/config/site";
import { getRecommendations, recommendationModels, type RecCat } from "@/lib/catalog";

export function HomeView() {
  const { hardware } = useHardware();
  const [activeCat, setActiveCat] = useState<RecCat>("text");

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

  const activeMeta =
    REC_CATEGORY_META_ZH.find((c) => c.key === activeCat) ?? REC_CATEGORY_META_ZH[0]!;
  const activePicks = recommendations[activeCat];

  return (
    <div className="space-y-14">
      {/* Pure Apple Hero (No orphan character wrapping on any viewport) */}
      <section className="space-y-3.5 text-center">
        <h1 className="mx-auto max-w-4xl text-balance text-3xl font-semibold leading-[1.2] tracking-tight text-[#1d1d1f] sm:text-[42px] dark:text-[#f5f5f7]">
          <span className="inline-block">你的设备，</span>
          <span className="inline-block">适合跑哪些本地模型？</span>
        </h1>
        <p className="mx-auto max-w-2xl text-balance text-[15px] leading-relaxed text-[#6e6e73] sm:text-[17px] dark:text-[#a1a1a6]">
          自动识别显卡与 Mac 内存，结合公开测评跑分，即时测算量化显存、上下文开销与生成速度。
        </p>
      </section>

      {/* Clean Apple Hardware Panel */}
      <HardwareBanner />

      {/* Quiet Key Numbers Strip */}
      <section className="apple-card grid grid-cols-3 divide-x divide-black/[0.06] rounded-3xl py-5 text-center dark:divide-white/[0.08]">
        <div>
          <div className="text-2xl font-semibold tabular-nums text-[#1d1d1f] sm:text-3xl dark:text-[#f5f5f7]">
            {runnableStats.smooth}
          </div>
          <div className="mt-1 text-xs text-[#86868b]">可流畅运行</div>
        </div>
        <div>
          <div className="text-2xl font-semibold tabular-nums text-[#1d1d1f] sm:text-3xl dark:text-[#f5f5f7]">
            {runnableStats.tight}
          </div>
          <div className="mt-1 text-xs text-[#86868b]">显存紧凑可用</div>
        </div>
        <div>
          <div className="text-2xl font-semibold tabular-nums text-[#1d1d1f] sm:text-3xl dark:text-[#f5f5f7]">
            {models.length}
          </div>
          <div className="mt-1 text-xs text-[#86868b]">已收录开源模型</div>
        </div>
      </section>

      {/* Scenario Best Picks */}
      <section className="space-y-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
              分场景最佳推荐
            </h2>
            <p className="mt-1 text-[13px] text-[#6e6e73] dark:text-[#a1a1a6]">
              {activeMeta.subtitle}
            </p>
          </div>

          <div className="overflow-x-auto pb-1">
            <GlassTabs<RecCat>
              aria-label="应用场景"
              size="sm"
              value={activeCat}
              onValueChange={setActiveCat}
              options={REC_CATEGORY_META_ZH.map((cat) => ({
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
              当前显存在该场景下暂无推荐的主力模型
            </p>
            <p className="mt-1 text-xs text-[#86868b]">
              可拖动上方显存滑块模拟更高配置，或切换至「轻量端侧」。
            </p>
          </div>
        )}

        <div className="text-center">
          <Link
            href="/models"
            className="text-sm font-medium text-[#0071e3] transition hover:underline dark:text-[#0a84ff]"
          >
            查看全部 {models.length} 款开源模型 →
          </Link>
        </div>
      </section>

      {/* Embedded Live Benchmark Comparison Chart */}
      <HomeBenchmarkPreview />

      {/* Minimal VRAM Tier Grid */}
      <section className="space-y-5">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
              按显存容量速查
            </h2>
            <p className="mt-1 text-[13px] text-[#6e6e73] dark:text-[#a1a1a6]">
              快速查看常见装机显存与统一内存档位的最佳模型清单
            </p>
          </div>
          <Link
            href="/compare"
            className="text-[13px] font-medium text-[#0071e3] hover:underline dark:text-[#0a84ff]"
          >
            硬件横向对比 →
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {SITE.vramTiers.map((gb) => {
            const noteMap: Record<number, string> = {
              8: "入门 · 7B–9B",
              12: "主流 · 14B",
              16: "进阶 · 24B–32B",
              24: "旗舰单卡 · 32B / 绘图",
              32: "高阶单卡 · 70B 量化",
              48: "工作站 / 双卡",
              64: "Mac 大内存 · MoE",
              128: "全能大参数",
            };
            return (
              <Link
                key={gb}
                href={`/vram/${gb}gb`}
                className="apple-card apple-card-interactive rounded-2xl p-5"
              >
                <div className="text-2xl font-semibold tabular-nums text-[#1d1d1f] dark:text-[#f5f5f7]">
                  {gb} GB
                </div>
                <div className="mt-1 text-xs text-[#86868b]">{noteMap[gb]}</div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
