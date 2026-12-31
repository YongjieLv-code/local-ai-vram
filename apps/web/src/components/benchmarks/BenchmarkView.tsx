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
import { LB_CATEGORIES_I18N } from "@/lib/i18n";

type ScopeFilter = "all" | "open" | "runnable";

const METRIC_EN: Record<string, string> = {
  lmarena: "Crowdsourced blind text preference Elo",
  "aa-intelligence": "Intelligence Index composite score",
  swebench: "Real-world GitHub issue resolution (%)",
  livebench: "Contamination-free monthly global average",
  gpqa: "Graduate-level science reasoning (open weights)",
  "image-arena": "Open text-to-image blind Elo",
  vbench: "Open video generation quality benchmark",
  "jev-decision": "Structured classification & decision benchmark",
};

function LeaderboardCard({
  board,
  scope,
  dark,
  zh,
}: {
  board: SiteLeaderboard;
  scope: ScopeFilter;
  dark: boolean;
  zh: boolean;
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
        <div className="flex items-start justify-between gap-3 border-b border-black/[0.06] pb-4 dark:border-white/[0.08]">
          <div className="min-w-0">
            <h2 className="text-[17px] font-semibold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
              {board.siteName}
            </h2>
            <p className="mt-0.5 text-xs text-[#86868b]">
              {zh ? board.metricName : (METRIC_EN[board.id] ?? board.metricName)} ·{" "}
              {zh ? `更新于 ${board.updatedAt}` : `Updated ${board.updatedAt}`}
            </p>
          </div>
          <a
            href={board.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#f5f5f7] px-2.5 py-1 text-[11px] font-medium text-[#0071e3] transition hover:bg-[#0071e3]/10 dark:bg-[#2c2c2e] dark:text-[#0a84ff] dark:hover:bg-[#0a84ff]/20"
          >
            {zh ? "官网" : "Source"}
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        {shown.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#86868b]">
            {zh
              ? "当前筛选条件下暂无匹配模型（该榜单模型可能需要更大显存）"
              : "No models match this filter for your current VRAM budget."}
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
                        {entry.openWeight ? (zh ? "开源" : "Open") : zh ? "闭源" : "Closed"}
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
                          title={zh ? `当前硬件评级 ${entry.grade}` : `Hardware grade ${entry.grade}`}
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

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-black/[0.05] pt-3.5 text-[11px] text-[#86868b] dark:border-white/[0.06]">
        <span className="line-clamp-1">{zh ? board.footnote : `Snapshot synced from ${board.siteName}`}</span>
        {visibleEntries.length > 8 && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="shrink-0 cursor-pointer font-medium text-[#0071e3] hover:underline dark:text-[#0a84ff]"
          >
            {expanded
              ? zh
                ? "收起"
                : "Collapse"
              : zh
                ? `全部 ${visibleEntries.length} 款`
                : `All ${visibleEntries.length}`}
          </button>
        )}
      </div>
    </article>
  );
}

export function BenchmarkView() {
  const { hardware, displayName, memoryBudgetLabel, theme, lang } = useHardware();
  const [scope, setScope] = useState<ScopeFilter>("all");
  const [category, setCategory] = useState<LeaderboardCategory>("all");
  const zh = lang === "zh";

  const boards = useMemo(() => buildSiteLeaderboards(hardware), [hardware]);
  const filteredBoards = useMemo(
    () => (category === "all" ? boards : boards.filter((b) => b.category === category)),
    [boards, category],
  );

  const dark = theme === "dark";
  const categories = LB_CATEGORIES_I18N[lang];

  return (
    <div className="space-y-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight text-[#1d1d1f] sm:text-4xl dark:text-[#f5f5f7]">
            {zh ? "多网站模型跑分榜" : "Multi-Site AI Leaderboards"}
          </h1>
          <p className="max-w-2xl text-[15px] leading-relaxed text-[#6e6e73] dark:text-[#a1a1a6]">
            {zh
              ? "汇总 LMArena、Artificial Analysis、SWE-bench、LiveBench、GPQA 与 VBench 等多个独立测评网站数据，直观对比闭源旗舰与本地开源模型实力。"
              : "Aggregated snapshots across LMArena, Artificial Analysis, SWE-bench Verified, LiveBench, GPQA & VBench—comparing closed flagships against local open-weight models."}
          </p>
        </div>

        <Link
          href="/tier"
          className="shrink-0 text-[13px] font-medium text-[#0071e3] hover:underline dark:text-[#0a84ff]"
        >
          {zh ? "查看本机 S–F 天梯图 →" : "Open S–F Tier List →"}
        </Link>
      </div>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
            {zh ? "近期各大榜单动态" : "Recent Leaderboard Highlights"}
          </h2>
          <span className="text-xs text-[#86868b]">
            {zh ? `当前参照硬件：${displayName}（${memoryBudgetLabel}）` : `Device: ${displayName} (${memoryBudgetLabel})`}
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

      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <GlassTabs<ScopeFilter>
          aria-label={zh ? "模型开源范围" : "Model scope"}
          size="sm"
          value={scope}
          onValueChange={setScope}
          options={[
            { value: "all", label: zh ? "全部（含闭源参照）" : "All Models" },
            { value: "open", label: zh ? "仅看开源" : "Open Weights" },
            { value: "runnable", label: zh ? "仅看本机可跑" : "Fits My Device" },
          ]}
        />

        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((c) => {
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

      <div className="flex flex-wrap items-center gap-5 text-xs text-[#86868b]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-4 rounded-full bg-[#0071e3] dark:bg-[#0a84ff]" />
          {zh ? "开源模型 · 当前硬件可跑" : "Open · Fits device"}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-4 rounded-full bg-[#5ac8fa] dark:bg-[#38bdf8]" />
          {zh ? "开源模型 · 需更大显存" : "Open · Needs more VRAM"}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-4 rounded-full bg-[#a1a1a6] dark:bg-[#636366]" />
          {zh ? "闭源旗舰参照" : "Closed flagship reference"}
        </span>
        <span className="sm:ml-auto">
          {zh ? "点击开源模型名称可直接测算显存与获取部署命令" : "Click any open model to inspect VRAM & run commands"}
        </span>
      </div>

      <section className="grid gap-5 lg:grid-cols-2">
        {filteredBoards.map((board) => (
          <LeaderboardCard key={board.id} board={board} scope={scope} dark={dark} zh={zh} />
        ))}
      </section>
    </div>
  );
}
