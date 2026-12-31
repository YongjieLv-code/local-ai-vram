"use client";

import { useMemo } from "react";
import { RotateCcw } from "lucide-react";
import { GlassTabs } from "@/components/liquid-glass";
import { RangeSlider } from "@/components/liquid-glass/controls/RangeSlider";
import { DevicePickerSelect, type PickerOption } from "@/components/shared/DevicePickerSelect";
import { useHardware } from "@/components/providers/HardwareProvider";
import { SITE } from "@/config/site";
import { formatDeviceMemoryZh, getDeviceListings } from "@/lib/catalog";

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
  } = useHardware();

  const deviceOptions = useMemo<PickerOption[]>(
    () =>
      getDeviceListings().map((d) => ({
        value: d.key,
        label: d.name,
        sublabel: `${formatDeviceMemoryZh(d)} · ${d.bandwidth} GB/s`,
        group: d.categoryZh,
      })),
    [],
  );

  const currentVram = isUnified
    ? hardware.totalUsableRAM ?? hardware.ramGB ?? 16
    : hardware.estimatedVRAM ?? hardware.ramGB ?? 16;

  const hasOverrides = Object.keys(overrides).length > 0;
  const gpuCountStr = String(hardware.gpuCount && hardware.gpuCount > 1 ? hardware.gpuCount : 1);

  return (
    <section className="apple-card rounded-3xl p-6 sm:p-8">
      <div className="space-y-6">
        {/* Header: Device Name + Picker */}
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
                  ? "正在识别当前设备"
                  : hasOverrides
                    ? "已手动切换硬件配置"
                    : "已从浏览器自动识别"}
              </span>
              {hardware.gpuSanitized && !hasOverrides && (
                <span className="text-amber-600 dark:text-amber-400">
                  · 浏览器屏蔽了具体显卡名，请手动选择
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
              placeholder="更换显卡 / Mac"
              onChange={(val) => selectDevice(val)}
              className="w-full sm:w-64"
            />
            {hasOverrides && (
              <button
                type="button"
                onClick={resetToDetected}
                title="恢复自动识别"
                className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-[#0071e3] transition hover:bg-[#0071e3]/10 dark:text-[#0a84ff] dark:hover:bg-[#0a84ff]/15"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                重置
              </button>
            )}
          </div>
        </div>

        {/* Clean Hairline Spec Row (No box-in-box noise) */}
        <div className="grid grid-cols-2 gap-y-4 border-y border-black/[0.06] py-5 sm:grid-cols-4 sm:divide-x sm:divide-black/[0.06] dark:border-white/[0.08] dark:sm:divide-white/[0.08]">
          <div className="sm:pr-5">
            <div className="text-xs text-[#86868b]">{isUnified ? "统一内存" : "可用显存"}</div>
            <div className="mt-1 text-lg font-semibold tabular-nums text-[#1d1d1f] dark:text-[#f5f5f7]">
              {memoryBudgetLabel}
            </div>
          </div>

          <div className="sm:px-5">
            <div className="text-xs text-[#86868b]">显存 / 内存带宽</div>
            <div className="mt-1 text-lg font-semibold tabular-nums text-[#1d1d1f] dark:text-[#f5f5f7]">
              {hardware.memoryBandwidth
                ? `${Math.round(hardware.memoryBandwidth * (hardware.gpuCount ?? 1))} GB/s`
                : "待估算"}
            </div>
          </div>

          <div className="sm:px-5">
            <div className="text-xs text-[#86868b]">
              {isUnified ? "内存架构" : "系统内存"}
            </div>
            <div className="mt-1 text-lg font-semibold tabular-nums text-[#1d1d1f] dark:text-[#f5f5f7]">
              {isUnified
                ? hardware.isAppleSilicon
                  ? "Apple Silicon"
                  : "共享内存"
                : hardware.systemRAM
                  ? `${hardware.systemRAM} GB`
                  : "未指定"}
            </div>
          </div>

          <div className="sm:pl-5">
            <div className="text-xs text-[#86868b]">
              {isUnified ? "系统预留" : "多卡数量"}
            </div>
            <div className="mt-1">
              {isUnified ? (
                <span className="text-sm font-medium text-[#1d1d1f] dark:text-[#f5f5f7]">
                  约 75% 可用于模型
                </span>
              ) : (
                <GlassTabs
                  aria-label="多卡数量"
                  size="sm"
                  value={gpuCountStr}
                  onValueChange={(val) => setGpuCount(Number(val))}
                  options={[
                    { value: "1", label: "1卡" },
                    { value: "2", label: "2卡" },
                    { value: "4", label: "4卡" },
                  ]}
                />
              )}
            </div>
          </div>
        </div>

        {/* Tactile Liquid Glass Slider + Quiet Presets */}
        {!compact && (
          <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="text-[#6e6e73] dark:text-[#a1a1a6]">
                  调节单卡{isUnified ? "内存" : "显存"}模拟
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
              <div className="mb-2.5 text-xs text-[#86868b]">常用设备快速切换</div>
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
