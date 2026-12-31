"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { GRADES } from "@vramlens/compatibility";
import { GlassTabs } from "@/components/liquid-glass";
import { useHardware } from "@/components/providers/HardwareProvider";
import {
  RECENT_LEADERBOARD_CHANGES,
  buildSiteLeaderboards,
  type LeaderboardCategory,
  type SiteLeaderboard,
} from "@/lib/leaderboards";

type ScopeFilter = "all" | "open" | "runnable";

const CATEGORIES: { value: LeaderboardCategory; label: string }[] = [
  { value: "all", label: "全部榜单" },
  { value: "overall", label: "综合能力" },
  { value: "coding", label: "编程工程" },
  { value: "reasoning", label: "科学推理" },
  { value: "multimodal", label: "绘图与视频" },
];

function LeaderboardCard({
  board,
  scope,
  dark,
}: {
  board: SiteLeaderboard;
  scope: ScopeFilter;
  dark: boolean;
}) {
  const [expanded, setExpanded] = useState(false);

  const visibleEntries = useMemo(() => {
    return board.entries.filter((e) => {
      if (scope === "open") return e.openWeight;
      if (scope === "runnable") {
        return e.openWeight && (e.status === "can-run" || e.status === "tight");
      }
      return true;
    });
  }, [board.entries, scope]);

  const shown = expanded ? visibleEntries : visibleEntries.slice(0, 8);
  const dynamicMax = Math.max(board.maxAxis, ...visibleEntries.map((e) => e.score));
  const dynamicMin = Math.min(
    board.minAxis,
    ...visibleEntries.map((e) => Math.floor(e.score * 0.95)),
  );
  const span = Math.max(1, dynamicMax - dynamicMin);

  return (
    <article className="apple-card flex flex-col justify-between rounded-3xl p-6">
      <div>
        {/* Card Header */}
        <div className="flex items-start justify-between gap-3 border-b border-black/[0.06] pb-4 dark:border-white/[0.08]">
          <div className="min-w-0">
            <h2 className="text-[17px] font-semibold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
              {board.siteName}
            </h2>
            <p className="mt-0.5 text-xs text-[#86868b]">
              {board.metricName} · 更新于 {board.updatedAt}
            </p>
          </div>
          <a
            href={board.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#f5f5f7] px-2.5 py-1 text-[11px] font-medium text-[#0071e3] transition hover:bg-[#0071e3]/10 dark:bg-[#2c2c2e] dark:text-[#0a84ff] dark:hover:bg-[#0a84ff]/20"
          >
            官网
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        {/* Horizontal Bar Chart */}
        {shown.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#86868b]">
            当前筛选条件下暂无匹配模型（该榜单模型可能需要更大显存）
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {shown.map((entry, idx) => {
              const pct = Math.max(14, Math.min(100, ((entry.score - dynamicMin) / span) * 84 + 16));
              const isRunnable = entry.status === "can-run" || entry.status === "tight";

              const barColor = !entry.openWeight
                ? dark
                  ? "#636366"
                  : "#a1a1a6"
                : isRunnable
                  ? dark
                    ? "#0a84ff"
                    : "#0071e3"
                  : dark
                    ? "#38bdf8"
                    : "#5ac8fa";

              return (
                <div key={`${board.id}-${entry.name}-${idx}`} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="w-4 shrink-0 text-[11px] tabular-nums text-[#86868b]">
                        {idx + 1}
                      </span>
                      {entry.modelId ? (
                        <Link
                          href={`/model/${entry.modelId}`}
                          className="truncate font-medium text-[#1d1d1f] transition hover:text-[#0071e3] dark:text-[#f5f5f7] dark:hover:text-[#0a84ff]"
                        >
                          {entry.name}
                        </Link>
                      ) : (
                        <span className="truncate font-medium text-[#1d1d1f] dark:text-[#f5f5f7]">
                          {entry.name}
                        </span>
                      )}
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] ${
                          entry.openWeight
                            ? "bg-[#0071e3]/10 text-[#0071e3] dark:bg-[#0a84ff]/20 dark:text-[#64d2ff]"
                            : "bg-black/[0.05] text-[#86868b] dark:bg-white/[0.08]"
                        }`}
                      >
                        {entry.openWeight ? "开源" : "闭源"}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 tabular-nums">
                      {entry.vramGB !== undefined && (
                        <span className="hidden text-[11px] text-[#86868b] sm:inline">
                          {entry.vramGB}G
                        </span>
                      )}
                      {entry.grade && (
                        <span
                          className="text-[11px] font-bold"
                          style={{ color: GRADES[entry.grade].color }}
                          title={`当前硬件评级 ${entry.grade}`}
                        >
                          {entry.grade}
                        </span>
                      )}
                      <span className="min-w-[46px] text-right font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
                        {entry.score}
                        {board.unit === "%" ? "%" : ""}
                      </span>
                    </div>
                  </div>

                  <div className="h-2 w-full overflow-hidden rounded-full bg-black/[0.05] dark:bg-white/[0.07]">
                    <div
                      className="h-full rounded-full transition-all duration-500 ease-out"
                      style={{ width: `${pct}%`, backgroundColor: barColor }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer / Expand */}
      <div className="mt-5 flex items-center justify-between gap-3 border-t border-black/[0.05] pt-3.5 text-[11px] text-[#86868b] dark:border-white/[0.06]">
        <span className="line-clamp-1">{board.footnote}</span>
        {visibleEntries.length > 8 && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="shrink-0 cursor-pointer font-medium text-[#0071e3] hover:underline dark:text-[#0a84ff]"
          >
            {expanded ? "收起" : `全部 ${visibleEntries.length} 款`}
          </button>
        )}
      </div>
    </article>
  );
}

export function BenchmarkView() {
  const { hardware, displayName, memoryBudgetLabel, theme } = useHardware();
  const [scope, setScope] = useState<ScopeFilter>("all");
  const [category, setCategory] = useState<LeaderboardCategory>("all");

  const boards = useMemo(() => buildSiteLeaderboards(hardware), [hardware]);
  const filteredBoards = useMemo(
    () => (category === "all" ? boards : boards.filter((b) => b.category === category)),
    [boards, category],
  );

  const dark = theme === "dark";

  return (
    <div className="space-y-10">
      {/* Page Heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight text-[#1d1d1f] sm:text-4xl dark:text-[#f5f5f7]">
            多网站模型跑分榜
          </h1>
          <p className="max-w-2xl text-[15px] leading-relaxed text-[#6e6e73] dark:text-[#a1a1a6]">
            汇总 LMArena、Artificial Analysis、SWE-bench、LiveBench、GPQA 与 VBench 等多个独立测评网站数据，直观对比闭源旗舰与本地开源模型实力。
          </p>
        </div>

        <Link
          href="/tier"
          className="shrink-0 text-[13px] font-medium text-[#0071e3] hover:underline dark:text-[#0a84ff]"
        >
          查看本机 S–F 天梯图 →
        </Link>
      </div>

      {/* Recent Leaderboard Changes Strip (like DataLearner #recent-leaderboard-changes) */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
            近期各大榜单动态
          </h2>
          <span className="text-xs text-[#86868b]">
            当前参照硬件：{displayName}（{memoryBudgetLabel}）
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {RECENT_LEADERBOARD_CHANGES.map((item) => (
            <a
              key={item.site}
              href={item.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="apple-card apple-card-interactive block rounded-2xl p-4"
            >
              <div className="flex items-center justify-between gap-2 text-[11px] text-[#86868b]">
                <span className="truncate font-medium text-[#0071e3] dark:text-[#0a84ff]">
                  {item.site}
                </span>
                <span className="shrink-0 tabular-nums">{item.date}</span>
              </div>
              <div className="mt-1.5 text-[13px] font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
                {item.headline}
              </div>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#6e6e73] dark:text-[#a1a1a6]">
                {item.detail}
              </p>
            </a>
          ))}
        </div>
      </section>

      {/* Compact Single-Row Filter Bar */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <GlassTabs<ScopeFilter>
          aria-label="模型开源范围"
          size="sm"
          value={scope}
          onValueChange={setScope}
          options={[
            { value: "all", label: "全部（含闭源参照）" },
            { value: "open", label: "仅看开源" },
            { value: "runnable", label: "仅看本机可跑" },
          ]}
        />

        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((c) => {
            const active = category === c.value;
            return (
              <button
                key={c.value}
                type="button"
                onClick={() => setCategory(c.value)}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? "bg-[#1d1d1f] text-white dark:bg-[#f5f5f7] dark:text-[#1d1d1f]"
                    : "bg-black/[0.05] text-[#6e6e73] hover:text-[#1d1d1f] dark:bg-white/[0.08] dark:text-[#a1a1a6] dark:hover:text-white"
                }`}
              >
                {c.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Quiet Color Legend */}
      <div className="flex flex-wrap items-center gap-5 text-xs text-[#86868b]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-4 rounded-full bg-[#0071e3] dark:bg-[#0a84ff]" />
          开源模型 · 当前硬件可跑
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-4 rounded-full bg-[#5ac8fa] dark:bg-[#38bdf8]" />
          开源模型 · 需更大显存
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-4 rounded-full bg-[#a1a1a6] dark:bg-[#636366]" />
          闭源旗舰参照
        </span>
        <span className="sm:ml-auto">点击开源模型名称可直接测算显存与获取国内部署命令</span>
      </div>

      {/* Multi-Website Leaderboard Charts Grid */}
      <section className="grid gap-5 lg:grid-cols-2">
        {filteredBoards.map((board) => (
          <LeaderboardCard key={board.id} board={board} scope={scope} dark={dark} />
        ))}
      </section>
    </div>
  );
}
