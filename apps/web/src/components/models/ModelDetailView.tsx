"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Copy, ExternalLink } from "lucide-react";
import {
  contextProfile,
  getAaBenchmark,
  getActiveParamsBillions,
  getDeploymentCommands,
  getIntelligenceIndex,
  getMemoryProfile,
  type AIModel,
} from "@vramlens/models";
import { GRADES, evaluateModelComplete } from "@vramlens/compatibility";
import { GlassActionButton, GlassButton, GlassTabs } from "@/components/liquid-glass";
import { RangeSlider } from "@/components/liquid-glass/controls/RangeSlider";
import { HardwareBanner } from "@/components/shared/HardwareBanner";
import { useHardware } from "@/components/providers/HardwareProvider";
import { defaultQuantIndex } from "@/lib/catalog";
import {
  GRADE_LABELS,
  STATUS_META,
  formatContextLen,
  getModelSummary,
  getProviderLabel,
  getQuantQualityLabel,
  getUseCaseLabel,
} from "@/lib/i18n";

type KvPrecision = "fp16" | "q8" | "q4";

const KV_MULTIPLIER: Record<KvPrecision, number> = {
  fp16: 1,
  q8: 0.52,
  q4: 0.28,
};

const CONTEXT_STOPS = [4096, 8192, 16384, 32768, 65536, 131072, 262144];

export function ModelDetailView({ model }: { model: AIModel }) {
  const { hardware, theme, lang } = useHardware();
  const zh = lang === "zh";

  const [selectedQuantName, setSelectedQuantName] = useState(
    () => model.quants[defaultQuantIndex(model)]?.name ?? model.quants[0]?.name ?? "Q4_K_M",
  );
  const [kvPrecision, setKvPrecision] = useState<KvPrecision>("fp16");

  const memProfile = getMemoryProfile(model);
  const ctxSpec = useMemo(() => contextProfile(model), [model]);
  const availableStops = useMemo(() => {
    if (memProfile !== "autoregressive" || model.contextLength <= 4096) return [4096];
    const filtered = CONTEXT_STOPS.filter((c) => c <= model.contextLength);
    if (!filtered.includes(model.contextLength) && model.contextLength <= 1_048_576) {
      filtered.push(model.contextLength);
    }
    return filtered.length > 0 ? filtered : [4096];
  }, [memProfile, model.contextLength]);

  const [ctxStopIndex, setCtxStopIndex] = useState(0);
  const contextTokens = availableStops[Math.min(ctxStopIndex, availableStops.length - 1)] ?? 4096;

  const extraCacheGB = useMemo(() => {
    if (memProfile !== "autoregressive" || ctxSpec.bytes <= 0 || contextTokens <= 4096) return 0;
    const raw = ((contextTokens - 4096) * ctxSpec.bytes) / 1024 ** 3;
    return Math.round(raw * KV_MULTIPLIER[kvPrecision] * 100) / 100;
  }, [memProfile, ctxSpec.bytes, contextTokens, kvPrecision]);

  const activeQuant =
    model.quants.find((q) => q.name === selectedQuantName) ?? model.quants[0]!;
  const totalVramNeeded = Math.round((activeQuant.vramGB + extraCacheGB) * 10) / 10;

  const activeEval = useMemo(
    () =>
      evaluateModelComplete(totalVramNeeded, hardware, model.paramsBillions, {
        activeParamsBillions: getActiveParamsBillions(model),
        cacheGB: extraCacheGB,
        memoryProfile: memProfile,
      }),
    [totalVramNeeded, hardware, model, extraCacheGB, memProfile],
  );

  const quantRows = useMemo(
    () =>
      model.quants.map((q) => {
        const vram = Math.round((q.vramGB + extraCacheGB) * 10) / 10;
        const ev = evaluateModelComplete(vram, hardware, model.paramsBillions, {
          activeParamsBillions: getActiveParamsBillions(model),
          cacheGB: extraCacheGB,
          memoryProfile: memProfile,
        });
        return { q, vram, ev };
      }),
    [model, extraCacheGB, hardware, memProfile],
  );

  const commands = useMemo(
    () => getDeploymentCommands(model, activeQuant.name),
    [model, activeQuant.name],
  );

  const gradeColor = GRADES[activeEval.grade].color;
  const gradeLabel = GRADE_LABELS[lang][activeEval.grade];
  const statusInfo = STATUS_META[lang][activeEval.status];
  const aaBench = getAaBenchmark(model.id);
  const aaIndex = getIntelligenceIndex(model.id);

  return (
    <div className="space-y-10">
      <div className="flex items-center justify-between text-[13px]">
        <Link
          href="/models"
          className="inline-flex items-center gap-1.5 font-medium text-[#0071e3] hover:underline dark:text-[#0a84ff]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {zh ? "返回模型库" : "Back to Models"}
        </Link>
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#86868b]">
          <span>{getProviderLabel(model.provider, lang)}</span>
          <span>·</span>
          <span className="tabular-nums">
            {model.params}
            {model.architecture === "moe" && model.activeParams
              ? zh
                ? `（激活 ${model.activeParams}）`
                : ` (${model.activeParams} active)`
              : ""}
          </span>
          {model.contextLength > 0 && (
            <>
              <span>·</span>
              <span>
                {zh ? "最大上下文 " : "Max context "}
                {formatContextLen(model.contextLength, lang)}
              </span>
            </>
          )}
          {model.license && (
            <>
              <span>·</span>
              <span>{model.license}</span>
            </>
          )}
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-3xl font-semibold tracking-tight text-[#1d1d1f] sm:text-4xl dark:text-[#f5f5f7]">
            {model.name}
          </h1>

          <GlassButton
            asChild
            size="md"
            material="tinted"
            className="self-start bg-[#0071e3] text-white sm:self-auto dark:bg-[#0a84ff]"
            icon={<ExternalLink className="h-4 w-4" />}
          >
            <a href={model.url} target="_blank" rel="noopener noreferrer">
              {zh ? "访问官方仓库" : "Official Repository"}
            </a>
          </GlassButton>
        </div>
        <p className="max-w-3xl text-[15px] leading-relaxed text-[#6e6e73] dark:text-[#a1a1a6]">
          {getModelSummary(model, lang)}
        </p>

        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
          {model.useCase.map((u) => (
            <span
              key={u}
              className="rounded-full bg-black/[0.05] px-3 py-1 text-[#1d1d1f] dark:bg-white/[0.08] dark:text-[#f5f5f7]"
            >
              {getUseCaseLabel(u, lang)}
            </span>
          ))}
          {aaBench && (
            <a
              href={aaBench.aaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-[#0071e3]/10 px-3 py-1 font-medium text-[#0071e3] hover:underline dark:bg-[#0a84ff]/20 dark:text-[#64d2ff]"
            >
              {aaBench.benchmarkName}: {aaBench.score}
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
          {aaIndex && (
            <a
              href={aaIndex.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-[#0071e3]/10 px-3 py-1 font-medium text-[#0071e3] hover:underline dark:bg-[#0a84ff]/20 dark:text-[#64d2ff]"
            >
              AA Index ({aaIndex.version}): {aaIndex.score}
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      </section>

      <HardwareBanner compact />

      <section className="apple-card rounded-3xl p-6 sm:p-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <div className="flex items-center gap-4">
              <div
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-2xl font-bold tabular-nums"
                style={{
                  backgroundColor: `${gradeColor}18`,
                  color: gradeColor,
                }}
              >
                {activeEval.grade}
              </div>
              <div>
                <div className="text-xs text-[#86868b]">
                  {zh ? `${activeQuant.name} 量化评估` : `${activeQuant.name} evaluation`}
                </div>
                <div className="mt-0.5 text-xl font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
                  {statusInfo.label} · {gradeLabel}
                </div>
                <div className="mt-0.5 text-xs text-[#86868b]">{statusInfo.hint}</div>
              </div>
            </div>

            <div className="grid grid-cols-3 divide-x divide-black/[0.06] border-t border-black/[0.06] pt-4 dark:divide-white/[0.08] dark:border-white/[0.08]">
              <div className="pr-3">
                <div className="text-[11px] text-[#86868b]">{zh ? "总需显存" : "Est. VRAM"}</div>
                <div className="mt-0.5 text-lg font-semibold tabular-nums text-[#1d1d1f] dark:text-[#f5f5f7]">
                  {totalVramNeeded} GB
                </div>
              </div>
              <div className="px-3">
                <div className="text-[11px] text-[#86868b]">{zh ? "预估速度" : "Est. Speed"}</div>
                <div className="mt-0.5 text-lg font-semibold tabular-nums text-[#1d1d1f] dark:text-[#f5f5f7]">
                  {activeEval.toksPerSec !== null ? `${activeEval.toksPerSec} t/s` : "—"}
                </div>
              </div>
              <div className="pl-3">
                <div className="text-[11px] text-[#86868b]">{zh ? "显存占比" : "Memory %"}</div>
                <div className="mt-0.5 text-lg font-semibold tabular-nums text-[#1d1d1f] dark:text-[#f5f5f7]">
                  {activeEval.memPct !== null ? `${activeEval.memPct}%` : "—"}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-center space-y-4 border-t border-black/[0.06] pt-6 lg:col-span-7 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8 dark:border-white/[0.08]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
                {zh ? "上下文长度 & KV Cache 模拟" : "Context Length & KV Cache Simulator"}
              </span>
              {availableStops.length > 1 && (
                <GlassTabs<KvPrecision>
                  aria-label="KV Precision"
                  size="sm"
                  value={kvPrecision}
                  onValueChange={setKvPrecision}
                  options={[
                    { value: "fp16", label: "KV FP16" },
                    { value: "q8", label: "KV Q8_0" },
                    { value: "q4", label: "KV Q4_0" },
                  ]}
                />
              )}
            </div>

            {availableStops.length > 1 ? (
              <>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#86868b]">
                    {zh ? `额外 KV 缓存：+${extraCacheGB} GB` : `Extra KV cache: +${extraCacheGB} GB`}
                  </span>
                  <span className="font-semibold tabular-nums text-[#0071e3] dark:text-[#0a84ff]">
                    {Math.round(contextTokens / 1024)}K tokens
                  </span>
                </div>
                <RangeSlider
                  label=""
                  showValue={false}
                  theme={theme}
                  color={theme === "dark" ? "#0a84ff" : "#0071e3"}
                  size="md"
                  min={0}
                  max={availableStops.length - 1}
                  step={1}
                  value={ctxStopIndex}
                  onChange={setCtxStopIndex}
                />
                <div className="flex justify-between text-[11px] tabular-nums text-[#86868b]">
                  {availableStops.map((stop) => (
                    <span key={stop}>{Math.round(stop / 1024)}K</span>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-xs leading-relaxed text-[#86868b]">
                {zh
                  ? "该模型为图像/视频扩散生成或固定上下文架构，显存占用主要由去噪器与分辨率决定。"
                  : "Diffusion or fixed-window architecture: peak memory is dominated by denoiser weights and activations."}
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-xl font-semibold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
            {zh ? "量化精度对照" : "Quantization Table"}
          </h2>
          <span className="text-xs text-[#86868b]">
            {zh ? "点击切换当前测算精度" : "Click a row to select precision"}
          </span>
        </div>

        <div className="apple-card overflow-x-auto rounded-3xl">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead>
              <tr className="border-b border-black/[0.06] text-xs text-[#86868b] dark:border-white/[0.08]">
                <th className="px-5 py-3.5 font-medium">{zh ? "精度" : "Quant"}</th>
                <th className="px-5 py-3.5 font-medium">{zh ? "质量说明" : "Quality"}</th>
                <th className="px-5 py-3.5 font-medium">{zh ? "预计显存" : "Est. VRAM"}</th>
                <th className="px-5 py-3.5 font-medium">{zh ? "磁盘大小" : "Disk Size"}</th>
                <th className="px-5 py-3.5 font-medium">{zh ? "预估速度" : "Est. Speed"}</th>
                <th className="px-5 py-3.5 font-medium">{zh ? "状态" : "Status"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {quantRows.map(({ q, vram, ev }) => {
                const selected = q.name === activeQuant.name;
                const gColor = GRADES[ev.grade].color;
                const st = STATUS_META[lang][ev.status];
                return (
                  <tr
                    key={q.name}
                    onClick={() => setSelectedQuantName(q.name)}
                    className={`cursor-pointer transition ${
                      selected
                        ? "bg-[#0071e3]/[0.07] dark:bg-[#0a84ff]/[0.14]"
                        : "hover:bg-black/[0.025] dark:hover:bg-white/[0.03]"
                    }`}
                  >
                    <td className="px-5 py-3.5 font-mono font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
                      <span className="inline-flex items-center gap-2">
                        {selected && <Check className="h-4 w-4 text-[#0071e3] dark:text-[#0a84ff]" />}
                        {q.name}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#6e6e73] dark:text-[#a1a1a6]">
                      {getQuantQualityLabel(q.quality, lang)}
                    </td>
                    <td className="px-5 py-3.5 font-semibold tabular-nums">{vram} GB</td>
                    <td className="px-5 py-3.5 tabular-nums text-[#86868b]">{q.diskGB} GB</td>
                    <td className="px-5 py-3.5 tabular-nums">
                      {ev.toksPerSec !== null ? `~${ev.toksPerSec} tok/s` : "—"}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                        style={{ backgroundColor: `${gColor}18`, color: gColor }}
                      >
                        {ev.grade} · {st.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {commands.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
            {zh ? "本地运行与国内镜像命令" : "Local Run & Download Commands"}
          </h2>

          <div className="grid gap-4 md:grid-cols-2">
            {commands.map((cmd) => (
              <div
                key={cmd.id}
                className="apple-card flex flex-col justify-between gap-4 rounded-2xl p-5"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[15px] font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
                      {zh ? cmd.label : cmd.id.toUpperCase()}
                    </span>
                    <span className="text-xs text-[#86868b]">{zh ? cmd.tag : activeQuant.name}</span>
                  </div>
                  <pre className="overflow-x-auto rounded-xl bg-[#1d1d1f] p-3.5 font-mono text-xs text-[#f5f5f7] dark:bg-black">
                    <code>{cmd.command}</code>
                  </pre>
                  {zh && <p className="text-xs leading-relaxed text-[#86868b]">{cmd.note}</p>}
                </div>

                <div className="flex justify-end">
                  <GlassActionButton
                    size="sm"
                    material="tinted"
                    className="bg-[#0071e3] text-white dark:bg-[#0a84ff]"
                    icon={<Copy className="h-3.5 w-3.5" />}
                    pendingLabel={zh ? "复制中" : "Copying"}
                    successLabel={zh ? "已复制" : "Copied"}
                    resetAfter={2000}
                    onAction={async () => {
                      await navigator.clipboard.writeText(cmd.command);
                    }}
                  >
                    {zh ? "复制命令" : "Copy"}
                  </GlassActionButton>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
