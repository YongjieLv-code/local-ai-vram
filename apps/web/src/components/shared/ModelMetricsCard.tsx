"use client";

import Link from "next/link";
import { getActiveParamsBillions, getMemoryProfile, type AIModel } from "@vramlens/models";
import {
  GRADES,
  evaluateModelComplete,
  memoryLevel,
  type HardwareInfo,
} from "@vramlens/compatibility";
import { useHardware } from "@/components/providers/HardwareProvider";
import { getDefaultQuant, getModelBenchmarkBadge } from "@/lib/catalog";
import {
  GRADE_LABELS,
  STATUS_META,
  getModelSummary,
  getProviderLabel,
} from "@/lib/i18n";

const LEVEL_BAR_COLORS = {
  ok: "bg-[#34c759]",
  tight: "bg-[#ff9f0a]",
  offload: "bg-[#ff9500]",
  over: "bg-[#ff3b30]",
};

interface ModelMetricsCardProps {
  model: AIModel;
  hardware: HardwareInfo;
  rank?: number;
}

export function ModelMetricsCard({ model, hardware, rank }: ModelMetricsCardProps) {
  const { lang } = useHardware();
  const quant = getDefaultQuant(model);
  const evaluation = evaluateModelComplete(quant.vramGB, hardware, model.paramsBillions, {
    activeParamsBillions: getActiveParamsBillions(model),
    memoryProfile: getMemoryProfile(model),
  });
  const gradeColor = GRADES[evaluation.grade].color;
  const gradeLabel = GRADE_LABELS[lang][evaluation.grade];
  const statusInfo = STATUS_META[lang][evaluation.status];
  const pct = evaluation.memPct ?? 0;
  const level = memoryLevel(evaluation.status, pct);
  const aaBadge = getModelBenchmarkBadge(model);

  return (
    <Link
      href={`/model/${model.id}`}
      className="apple-card apple-card-interactive group flex flex-col justify-between rounded-2xl p-5"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs text-[#86868b]">
              {rank !== undefined && (
                <span className="font-semibold tabular-nums text-[#0071e3] dark:text-[#0a84ff]">
                  #{rank}
                </span>
              )}
              <span className="truncate">{getProviderLabel(model.provider, lang)}</span>
              <span>·</span>
              <span className="tabular-nums">{model.params}</span>
              {model.architecture === "moe" && model.activeParams && (
                <span className="tabular-nums">({model.activeParams})</span>
              )}
            </div>
            <h3 className="mt-1 truncate text-[17px] font-semibold tracking-tight text-[#1d1d1f] transition group-hover:text-[#0071e3] dark:text-[#f5f5f7] dark:group-hover:text-[#0a84ff]">
              {model.name}
            </h3>
          </div>

          <span
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-sm font-bold tabular-nums"
            style={{
              backgroundColor: `${gradeColor}18`,
              color: gradeColor,
            }}
            title={`${evaluation.grade} · ${gradeLabel}`}
          >
            {evaluation.grade}
          </span>
        </div>

        <p className="mt-2.5 line-clamp-2 text-[13px] leading-relaxed text-[#6e6e73] dark:text-[#a1a1a6]">
          {getModelSummary(model, lang)}
        </p>
      </div>

      <div className="mt-5 space-y-2.5">
        <div className="flex items-center justify-between text-xs tabular-nums">
          <div className="flex items-center gap-2 text-[#1d1d1f] dark:text-[#f5f5f7]">
            <span className="font-semibold">{quant.vramGB} GB</span>
            <span className="text-[#86868b]">{quant.name}</span>
            {aaBadge && <span className="text-[#86868b]">· {aaBadge}</span>}
          </div>
          <span className="font-medium text-[#6e6e73] dark:text-[#a1a1a6]">
            {evaluation.toksPerSec !== null ? `~${evaluation.toksPerSec} tok/s` : statusInfo.label}
          </span>
        </div>

        <div className="h-[3px] w-full overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/[0.1]">
          <div
            className={`h-full rounded-full transition-all duration-300 ${LEVEL_BAR_COLORS[level]}`}
            style={{ width: `${Math.min(100, Math.max(4, pct))}%` }}
          />
        </div>
      </div>
    </Link>
  );
}
