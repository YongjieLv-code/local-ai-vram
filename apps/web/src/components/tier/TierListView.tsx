"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download } from "lucide-react";
import {
  getActiveParamsBillions,
  getMemoryProfile,
  isChineseModel,
  matchesUseCategory,
} from "@vramlens/models";
import { GRADES, evaluateModelComplete, type Grade } from "@vramlens/compatibility";
import { GlassActionButton, GlassTabs } from "@/components/liquid-glass";
import { Switch } from "@/components/liquid-glass/controls/Switch";
import { HardwareBanner } from "@/components/shared/HardwareBanner";
import { useHardware } from "@/components/providers/HardwareProvider";
import { recommendationModels } from "@/lib/catalog";

type TierCat = "all" | "text" | "code" | "image" | "video";

const TIER_ORDER: Grade[] = ["S", "A", "B", "C", "D", "F"];

export function TierListView() {
  const { hardware, displayName, memoryBudgetLabel, theme } = useHardware();
  const [cat, setCat] = useState<TierCat>("all");
  const [onlyChinese, setOnlyChinese] = useState(false);

  const grouped = useMemo(() => {
    const map: Record<Grade, { id: string; name: string; vramGB: number; toks: number | null }[]> = {
      S: [],
      A: [],
      B: [],
      C: [],
      D: [],
      F: [],
      "?": [],
    };

    for (const item of recommendationModels) {
      if (cat !== "all" && !matchesUseCategory(item.uses, item.params, cat)) continue;
      if (onlyChinese && !isChineseModel(item.model)) continue;

      const ev = evaluateModelComplete(item.vramGB, hardware, item.params, {
        activeParamsBillions: getActiveParamsBillions(item.model),
        memoryProfile: getMemoryProfile(item.model),
      });
      map[ev.grade].push({
        id: item.id,
        name: item.name,
        vramGB: item.vramGB,
        toks: ev.toksPerSec,
      });
    }

    for (const g of TIER_ORDER) {
      map[g].sort((a, b) => (b.toks ?? 0) - (a.toks ?? 0) || a.vramGB - b.vramGB);
    }
    return map;
  }, [hardware, cat, onlyChinese]);

  const exportTierImage = async () => {
    const width = 1200;
    const pad = 44;
    const headerH = 104;
    const rowMinH = 90;

    const visibleRows = TIER_ORDER.map((grade) => {
      const items = grouped[grade].slice(0, 14);
      const cols = 4;
      const lines = Math.max(1, Math.ceil(items.length / cols));
      const h = Math.max(rowMinH, lines * 40 + 28);
      return { grade, items, h };
    });

    const totalH = headerH + visibleRows.reduce((s, r) => s + r.h + 12, 0) + 64;
    const canvas = document.createElement("canvas");
    canvas.width = width * 2;
    canvas.height = totalH * 2;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.scale(2, 2);

    // Clean Apple light or dark canvas export matching current theme
    const isDark = theme === "dark";
    ctx.fillStyle = isDark ? "#000000" : "#f5f5f7";
    ctx.fillRect(0, 0, width, totalH);

    ctx.fillStyle = "#86868b";
    ctx.font = '500 13px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText("本地 AI 模型适配天梯图（S–F 评级）", pad, 42);

    ctx.fillStyle = isDark ? "#f5f5f7" : "#1d1d1f";
    ctx.font = '600 26px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`${displayName} · ${memoryBudgetLabel}`, pad, 78);

    let y = headerH;
    for (const row of visibleRows) {
      const gInfo = GRADES[row.grade];

      ctx.fillStyle = isDark ? "#1c1c1e" : "#ffffff";
      ctx.beginPath();
      ctx.roundRect(pad, y, width - pad * 2, row.h, 18);
      ctx.fill();

      ctx.fillStyle = `${gInfo.color}22`;
      ctx.beginPath();
      ctx.roundRect(pad + 12, y + 12, 92, row.h - 24, 12);
      ctx.fill();

      ctx.fillStyle = gInfo.color;
      ctx.font = '700 30px -apple-system, ui-monospace, monospace';
      ctx.fillText(gInfo.letter, pad + 47, y + row.h / 2 + 4);

      ctx.font = '500 12px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(gInfo.label, pad + 34, y + row.h / 2 + 23);

      const chipStartX = pad + 122;
      const chipW = (width - pad * 2 - 138) / 4;
      if (row.items.length === 0) {
        ctx.fillStyle = "#86868b";
        ctx.font = '13px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillText("当前评级无模型", chipStartX + 8, y + row.h / 2 + 5);
      } else {
        row.items.forEach((item, idx) => {
          const col = idx % 4;
          const line = Math.floor(idx / 4);
          const cx = chipStartX + col * chipW;
          const cy = y + 14 + line * 40;
          ctx.fillStyle = isDark ? "#2c2c2e" : "#f5f5f7";
          ctx.beginPath();
          ctx.roundRect(cx, cy, chipW - 10, 32, 9);
          ctx.fill();

          ctx.fillStyle = isDark ? "#f5f5f7" : "#1d1d1f";
          ctx.font = '500 12px "PingFang SC", "Microsoft YaHei", sans-serif';
          const shortName = item.name.length > 18 ? `${item.name.slice(0, 17)}…` : item.name;
          ctx.fillText(shortName, cx + 10, cy + 20);

          ctx.fillStyle = "#86868b";
          ctx.font = '11px ui-monospace, monospace';
          const rightText = item.toks ? `${item.toks}t/s` : `${item.vramGB}G`;
          ctx.fillText(rightText, cx + chipW - 56, cy + 20);
        });
      }

      y += row.h + 12;
    }

    ctx.fillStyle = "#86868b";
    ctx.font = '12px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText("理论显存与速度估算仅供参考", pad, totalH - 22);

    const url = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.download = `ai-tier-${displayName.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]+/g, "-")}.png`;
    link.href = url;
    link.click();
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <Link
            href="/benchmarks"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0071e3] hover:underline dark:text-[#0a84ff]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            返回跑分对比
          </Link>
          <h1 className="text-3xl font-semibold tracking-tight text-[#1d1d1f] sm:text-4xl dark:text-[#f5f5f7]">
            S–F 适配天梯图
          </h1>
          <p className="text-[15px] text-[#6e6e73] dark:text-[#a1a1a6]">
            按当前硬件分组展示全部主力模型梯队，支持一键导出高清 PNG。
          </p>
        </div>

        <GlassActionButton
          size="md"
          material="tinted"
          className="bg-[#0071e3] text-white dark:bg-[#0a84ff]"
          icon={<Download className="h-4 w-4" />}
          pendingLabel="生成中"
          successLabel="已保存长图"
          resetAfter={2200}
          onAction={exportTierImage}
        >
          导出 PNG 长图
        </GlassActionButton>
      </div>

      <HardwareBanner compact />

      <div className="apple-card flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5">
        <div className="overflow-x-auto pb-1">
          <GlassTabs<TierCat>
            aria-label="天梯图类别"
            size="sm"
            value={cat}
            onValueChange={setCat}
            options={[
              { value: "all", label: "全部" },
              { value: "text", label: "对话推理" },
              { value: "code", label: "编程" },
              { value: "image", label: "绘图" },
              { value: "video", label: "视频" },
            ]}
          />
        </div>

        <Switch
          size="sm"
          theme={theme}
          color={theme === "dark" ? "#0a84ff" : "#0071e3"}
          checked={onlyChinese}
          onChange={setOnlyChinese}
          label="仅看国产开源"
        />
      </div>

      <div className="space-y-3">
        {TIER_ORDER.map((grade) => {
          const info = GRADES[grade];
          const items = grouped[grade];
          return (
            <div
              key={grade}
              className="apple-card flex flex-col gap-3 rounded-2xl p-3.5 sm:flex-row sm:items-stretch"
            >
              <div
                className="flex shrink-0 items-center justify-between rounded-xl px-4 py-3 sm:w-28 sm:flex-col sm:justify-center sm:text-center"
                style={{ backgroundColor: `${info.color}18` }}
              >
                <span className="text-3xl font-bold leading-none tabular-nums" style={{ color: info.color }}>
                  {info.letter}
                </span>
                <span className="mt-1 text-xs font-medium" style={{ color: info.color }}>
                  {info.label}
                </span>
                <span className="text-[10px] tabular-nums text-[#86868b] sm:mt-1">
                  {items.length} 款
                </span>
              </div>

              <div className="flex flex-1 flex-wrap content-start gap-2 py-1">
                {items.length > 0 ? (
                  items.map((m) => (
                    <Link
                      key={m.id}
                      href={`/model/${m.id}`}
                      className="apple-inset inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs transition hover:ring-1 hover:ring-[#0071e3] dark:hover:ring-[#0a84ff]"
                    >
                      <span className="font-medium text-[#1d1d1f] dark:text-[#f5f5f7]">{m.name}</span>
                      <span className="tabular-nums text-[#86868b]">
                        {m.toks ? `${m.toks} t/s` : `${m.vramGB}G`}
                      </span>
                    </Link>
                  ))
                ) : (
                  <span className="self-center px-2 text-xs text-[#86868b]">该评级暂无模型</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
