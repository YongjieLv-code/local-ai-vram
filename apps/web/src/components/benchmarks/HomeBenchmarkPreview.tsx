"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { GRADES } from "@vramlens/compatibility";
import { GlassTabs } from "@/components/liquid-glass";
import { useHardware } from "@/components/providers/HardwareProvider";
import { BENCHMARK_METAS, getBenchmarkRows, type BenchmarkKey } from "@/lib/benchmarks";

export function HomeBenchmarkPreview() {
  const { hardware, displayName, theme, lang } = useHardware();
  const [metric, setMetric] = useState<BenchmarkKey>("gpqa");
  const zh = lang === "zh";

  const meta = BENCHMARK_METAS[metric];
  const runnableTop = useMemo(() => {
    const all = getBenchmarkRows(metric, hardware);
    const fits = all.filter((r) => r.status === "can-run" || r.status === "tight");
    return (fits.length > 0 ? fits : all).slice(0, 7);
  }, [metric, hardware]);

  const maxScore = useMemo(
    () => Math.max(...runnableTop.map((r) => r.score), meta.maxScore * 0.5, 1),
    [runnableTop, meta],
  );
  const minScore = useMemo(
    () => Math.max(0, Math.min(...runnableTop.map((r) => r.score), meta.minScore) * 0.85),
    [runnableTop, meta],
  );

  const dark = theme === "dark";
  const unitDisplay = !zh && meta.unit === "分" ? "pts" : meta.unit;

  return (
    <section className="apple-card rounded-3xl p-6 sm:p-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[#1d1d1f] sm:text-2xl dark:text-[#f5f5f7]">
            {zh ? "当前硬件可运行 · 权威跑分对比" : "Top Benchmarked Models That Fit"}
          </h2>
          <p className="mt-1 text-[13px] text-[#6e6e73] dark:text-[#a1a1a6]">
            {zh ? `基于 ${displayName} 筛选出高分模型 · 数据源自 ` : `Filtered for ${displayName} · Source: `}
            <a
              href={meta.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 text-[#0071e3] hover:underline dark:text-[#0a84ff]"
            >
              {meta.sourceName}
              <ExternalLink className="h-3 w-3" />
            </a>
          </p>
        </div>

        <div className="flex items-center gap-4">
          <GlassTabs<BenchmarkKey>
            aria-label={zh ? "首页跑分榜单" : "Benchmark leaderboard"}
            size="sm"
            value={metric}
            onValueChange={setMetric}
            options={[
              { value: "gpqa", label: zh ? "GPQA 推理" : "GPQA" },
              { value: "aa-v5", label: zh ? "综合智力" : "AA Index" },
              { value: "image-elo", label: zh ? "AI 绘图" : "Image Elo" },
            ]}
          />
        </div>
      </div>

      <div className="mt-6 space-y-3.5">
        {runnableTop.map((row, idx) => {
          const pct = Math.max(
            10,
            Math.min(100, ((row.score - minScore) / Math.max(1, maxScore - minScore)) * 84 + 16),
          );
          const barColor =
            row.status === "can-run"
              ? dark
                ? "#0a84ff"
                : "#0071e3"
              : row.status === "tight"
                ? "#ff9f0a"
                : dark
                  ? "#48484a"
                  : "#c7c7cc";

          return (
            <Link
              key={row.id}
              href={`/model/${row.id}`}
              className="group grid grid-cols-1 items-center gap-1.5 sm:grid-cols-12 sm:gap-4"
            >
              <div className="flex items-center gap-2.5 sm:col-span-4 min-w-0">
                <span className="w-4 text-xs tabular-nums text-[#86868b]">{idx + 1}</span>
                <span className="truncate text-[14px] font-medium text-[#1d1d1f] transition group-hover:text-[#0071e3] dark:text-[#f5f5f7] dark:group-hover:text-[#0a84ff]">
                  {row.name}
                </span>
              </div>

              <div className="sm:col-span-5">
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/[0.05] dark:bg-white/[0.08]">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%`, backgroundColor: barColor }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 text-xs tabular-nums sm:col-span-3 sm:justify-end">
                <span className="font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
                  {row.score} {unitDisplay}
                </span>
                <span className="text-[#86868b]">{row.vramGB}G</span>
                <span className="font-bold" style={{ color: GRADES[row.grade].color }}>
                  {row.grade}
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-black/[0.06] pt-4 text-xs dark:border-white/[0.08]">
        <span className="text-[#86868b]">
          {zh
            ? `更新日期：${meta.updatedAt} · 更多 LMArena / SWE-bench / LiveBench 榜单对比`
            : `Updated ${meta.updatedAt} · Compare LMArena, SWE-bench, LiveBench & more`}
        </span>
        <Link
          href="/benchmarks"
          className="font-medium text-[#0071e3] hover:underline dark:text-[#0a84ff]"
        >
          {zh ? "查看多站跑分榜 →" : "All leaderboards →"}
        </Link>
      </div>
    </section>
  );
}
