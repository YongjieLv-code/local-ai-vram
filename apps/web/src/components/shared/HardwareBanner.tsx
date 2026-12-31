"use client";

import { useMemo } from "react";
import { RotateCcw } from "lucide-react";
import { GlassTabs } from "@/components/liquid-glass";
import { RangeSlider } from "@/components/liquid-glass/controls/RangeSlider";
import { DevicePickerSelect, type PickerOption } from "@/components/shared/DevicePickerSelect";
import { useHardware } from "@/components/providers/HardwareProvider";
import { SITE } from "@/config/site";
import { getDeviceListings } from "@/lib/catalog";
import { formatDeviceMemory } from "@/lib/i18n";

const VRAM_STOPS = [4, 6, 8, 10, 12, 16, 24, 32, 48, 64, 96, 128, 192];

function closestStopIndex(gb: number): number {
  let bestIdx = 3;
  let bestDiff = Infinity;
  VRAM_STOPS.forEach((v, idx) => {
    const diff = Math.abs(v - gb);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIdx = idx;
    }
  });
  return bestIdx;
}

export function HardwareBanner({ compact = false }: { compact?: boolean }) {
  const {
    hardware,
    overrides,
    detecting,
    displayName,
    isUnified,
    memoryBudgetLabel,
    selectDevice,
    setVramOrRam,
    setGpuCount,
    resetToDetected,
    theme,
    lang,
  } = useHardware();

  const zh = lang === "zh";

  const deviceOptions = useMemo<PickerOption[]>(
    () =>
      getDeviceListings().map((d) => ({
        value: d.key,
        label: d.name,
        sublabel: `${formatDeviceMemory(d, lang)} · ${d.bandwidth} GB/s`,
        group: zh ? d.categoryZh : d.category,
      })),
    [lang, zh],
  );

  const currentVram = isUnified
    ? hardware.totalUsableRAM ?? hardware.ramGB ?? 16
    : hardware.estimatedVRAM ?? hardware.ramGB ?? 16;

  const hasOverrides = Object.keys(overrides).length > 0;
  const gpuCountStr = String(hardware.gpuCount && hardware.gpuCount > 1 ? hardware.gpuCount : 1);

  return (
    <section className="apple-card rounded-3xl p-6 sm:p-8">
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-[#86868b]">
              <span
                className={`h-2 w-2 rounded-full ${
                  detecting ? "bg-amber-400" : "bg-[#34c759]"
                }`}
              />
              <span>
                {detecting
                  ? zh
                    ? "正在识别当前设备"
                    : "Detecting hardware..."
                  : hasOverrides
                    ? zh
                      ? "已手动切换硬件配置"
                      : "Custom hardware selected"
                    : zh
                      ? "已从浏览器自动识别"
                      : "Detected automatically"}
              </span>
              {hardware.gpuSanitized && !hasOverrides && (
                <span className="text-amber-600 dark:text-amber-400">
                  {zh ? "· 浏览器屏蔽了具体显卡名，请手动选择" : "· GPU masked by browser, pick manually"}
                </span>
              )}
            </div>
            <h2 className="text-2xl font-semibold tracking-tight text-[#1d1d1f] sm:text-[28px] dark:text-[#f5f5f7]">
              {displayName}
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            <DevicePickerSelect
              value={overrides.device ?? null}
              options={deviceOptions}
              placeholder={zh ? "更换显卡 / Mac" : "Switch GPU / Mac"}
              searchPlaceholder={zh ? "搜索显卡或 Mac（如 4090D、M4 Max）" : "Search GPU or Mac (e.g. 4090, M4 Max)"}
              onChange={(val) => selectDevice(val)}
              className="w-full sm:w-64"
            />
            {hasOverrides && (
              <button
                type="button"
                onClick={resetToDetected}
                title={zh ? "恢复自动识别" : "Reset to detected"}
                className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-[#0071e3] transition hover:bg-[#0071e3]/10 dark:text-[#0a84ff] dark:hover:bg-[#0a84ff]/15"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {zh ? "重置" : "Reset"}
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-y-4 border-y border-black/[0.06] py-5 sm:grid-cols-4 sm:divide-x sm:divide-black/[0.06] dark:border-white/[0.08] dark:sm:divide-white/[0.08]">
          <div className="sm:pr-5">
            <div className="text-xs text-[#86868b]">
              {isUnified ? (zh ? "统一内存" : "Unified Memory") : zh ? "可用显存" : "Available VRAM"}
            </div>
            <div className="mt-1 text-lg font-semibold tabular-nums text-[#1d1d1f] dark:text-[#f5f5f7]">
              {memoryBudgetLabel}
            </div>
          </div>

          <div className="sm:px-5">
            <div className="text-xs text-[#86868b]">{zh ? "显存 / 内存带宽" : "Memory Bandwidth"}</div>
            <div className="mt-1 text-lg font-semibold tabular-nums text-[#1d1d1f] dark:text-[#f5f5f7]">
              {hardware.memoryBandwidth
                ? `${Math.round(hardware.memoryBandwidth * (hardware.gpuCount ?? 1))} GB/s`
                : zh
                  ? "待估算"
                  : "Estimating"}
            </div>
          </div>

          <div className="sm:px-5">
            <div className="text-xs text-[#86868b]">
              {isUnified ? (zh ? "内存架构" : "Architecture") : zh ? "系统内存" : "System RAM"}
            </div>
            <div className="mt-1 text-lg font-semibold tabular-nums text-[#1d1d1f] dark:text-[#f5f5f7]">
              {isUnified
                ? hardware.isAppleSilicon
                  ? "Apple Silicon"
                  : zh
                    ? "共享内存"
                    : "Unified"
                : hardware.systemRAM
                  ? `${hardware.systemRAM} GB`
                  : zh
                    ? "未指定"
                    : "N/A"}
            </div>
          </div>

          <div className="sm:pl-5">
            <div className="text-xs text-[#86868b]">
              {isUnified ? (zh ? "系统预留" : "OS Reserve") : zh ? "多卡数量" : "GPU Count"}
            </div>
            <div className="mt-1">
              {isUnified ? (
                <span className="text-sm font-medium text-[#1d1d1f] dark:text-[#f5f5f7]">
                  {zh ? "约 75% 可用于模型" : "~75% usable for models"}
                </span>
              ) : (
                <GlassTabs
                  aria-label={zh ? "多卡数量" : "GPU Count"}
                  size="sm"
                  value={gpuCountStr}
                  onValueChange={(val) => setGpuCount(Number(val))}
                  options={[
                    { value: "1", label: zh ? "1卡" : "1×" },
                    { value: "2", label: zh ? "2卡" : "2×" },
                    { value: "4", label: zh ? "4卡" : "4×" },
                  ]}
                />
              )}
            </div>
          </div>
        </div>

        {!compact && (
          <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="text-[#6e6e73] dark:text-[#a1a1a6]">
                  {zh
                    ? `调节单卡${isUnified ? "内存" : "显存"}模拟`
                    : `Adjust ${isUnified ? "memory" : "VRAM"} capacity`}
                </span>
                <span className="font-semibold tabular-nums text-[#0071e3] dark:text-[#0a84ff]">
                  {currentVram} GB
                </span>
              </div>
              <RangeSlider
                label=""
                showValue={false}
                theme={theme}
                color={theme === "dark" ? "#0a84ff" : "#0071e3"}
                size="md"
                min={0}
                max={VRAM_STOPS.length - 1}
                step={1}
                value={closestStopIndex(currentVram)}
                onChange={(idx) => {
                  const nextGb = VRAM_STOPS[idx];
                  if (nextGb) setVramOrRam(nextGb);
                }}
              />
              <div className="flex justify-between text-[11px] tabular-nums text-[#86868b]">
                <span>4 GB</span>
                <span>12 GB</span>
                <span>24 GB</span>
                <span>64 GB</span>
                <span>192 GB</span>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="mb-2.5 text-xs text-[#86868b]">
                {zh ? "常用设备快速切换" : "Popular hardware presets"}
              </div>
              <div className="flex flex-wrap gap-2">
                {SITE.quickPresets.map((preset) => {
                  const active =
                    overrides.device === preset.key &&
                    (!("ramGB" in preset) || overrides.ramGB === preset.ramGB);
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        selectDevice(preset.key, "ramGB" in preset ? preset.ramGB : undefined)
                      }
                      className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium tabular-nums transition ${
                        active
                          ? "bg-[#1d1d1f] text-white dark:bg-[#f5f5f7] dark:text-[#1d1d1f]"
                          : "bg-[#f5f5f7] text-[#1d1d1f] hover:bg-black/[0.08] dark:bg-[#2c2c2e] dark:text-[#f5f5f7] dark:hover:bg-white/[0.14]"
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
