"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";
import { REC_CATEGORY_META_ZH } from "@vramlens/models";
import { applyOverrides, getDeviceOverrides, type HardwareInfo } from "@vramlens/compatibility";
import { GlassTabs } from "@/components/liquid-glass";
import { ModelMetricsCard } from "@/components/shared/ModelMetricsCard";
import { useHardware } from "@/components/providers/HardwareProvider";
import { formatDeviceMemoryZh, getRecommendations, type DeviceListing, type RecCat } from "@/lib/catalog";

function buildDeviceHardware(device: DeviceListing): HardwareInfo {
  const base: HardwareInfo = {
    gpuRenderer: null,
    gpuVendor: null,
    gpuCores: null,
    ramGB: device.memoryGB ?? 16,
    estimatedVRAM: device.memoryKind === "vram" ? device.memoryGB : null,
    memoryBandwidth: device.bandwidth,
    systemRAM: device.memoryKind === "vram" ? 32 : null,
    deviceMemoryRaw: null,
    webgpu: true,
    webgpuDevice: null,
    webgpuArch: null,
    isAppleSilicon: device.key.startsWith("apple:"),
    isUnifiedMemory: device.memoryKind === "unified" && !device.key.startsWith("apple:"),
    isSbc: device.key.startsWith("sbc:"),
    gpuCount: 1,
    totalUsableRAM: device.memoryGB ?? 16,
    platform: null,
    cpuBenchmark: null,
    isMobile: device.key.startsWith("mobile:"),
    deviceName: device.name,
  };
  const preset = getDeviceOverrides(device.key);
  return preset ? applyOverrides(base, preset) : base;
}

export function DeviceDetailView({ device }: { device: DeviceListing }) {
  const { overrides, selectDevice } = useHardware();
  const [activeCat, setActiveCat] = useState<RecCat>("text");

  const deviceHw = useMemo(() => buildDeviceHardware(device), [device]);
  const recs = useMemo(() => getRecommendations(deviceHw, 9), [deviceHw]);
  const isCurrent = overrides.device === device.key;

  return (
    <div className="space-y-10">
      <div className="flex items-center justify-between text-[13px]">
        <Link
          href="/devices"
          className="inline-flex items-center gap-1.5 font-medium text-[#0071e3] hover:underline dark:text-[#0a84ff]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          返回硬件库
        </Link>

        <button
          type="button"
          onClick={() => selectDevice(device.key)}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition ${
            isCurrent
              ? "bg-[#34c759]/15 text-[#248a3d] dark:text-[#30d158]"
              : "bg-[#0071e3] text-white hover:opacity-90 dark:bg-[#0a84ff]"
          }`}
        >
          {isCurrent && <Check className="h-3.5 w-3.5" />}
          {isCurrent ? "已是当前评测硬件" : "设为全局评测硬件"}
        </button>
      </div>

      <section className="apple-card rounded-3xl p-6 sm:p-8">
        <div className="space-y-5">
          <div>
            <div className="text-xs font-medium text-[#86868b]">{device.categoryZh}</div>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#1d1d1f] sm:text-4xl dark:text-[#f5f5f7]">
              {device.name}
            </h1>
          </div>

          <div className="grid grid-cols-1 gap-y-4 border-t border-black/[0.06] pt-5 sm:grid-cols-3 sm:divide-x sm:divide-black/[0.06] dark:border-white/[0.08] dark:sm:divide-white/[0.08]">
            <div className="sm:pr-6">
              <div className="text-xs text-[#86868b]">显存 / 内存</div>
              <div className="mt-1 text-xl font-semibold tabular-nums">
                {formatDeviceMemoryZh(device)}
              </div>
            </div>
            <div className="sm:px-6">
              <div className="text-xs text-[#86868b]">理论带宽</div>
              <div className="mt-1 text-xl font-semibold tabular-nums">
                {device.bandwidth} GB/s
              </div>
            </div>
            <div className="sm:pl-6">
              <div className="text-xs text-[#86868b]">内存架构</div>
              <div className="mt-1 text-lg font-semibold">
                {device.memoryKind === "vram"
                  ? "独立显存"
                  : device.memoryKind === "unified"
                    ? "统一 / 共享内存"
                    : "移动端内存"}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-5">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <h2 className="text-xl font-semibold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
            适配的主力模型
          </h2>
          <div className="overflow-x-auto pb-1">
            <GlassTabs<RecCat>
              aria-label="模型类别"
              size="sm"
              value={activeCat}
              onValueChange={setActiveCat}
              options={REC_CATEGORY_META_ZH.map((c) => ({
                value: c.key,
                label: c.shortTitle,
              }))}
            />
          </div>
        </div>

        {recs[activeCat].length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recs[activeCat].map((item, idx) => (
              <ModelMetricsCard
                key={item.id}
                model={item.model}
                hardware={deviceHw}
                rank={idx + 1}
              />
            ))}
          </div>
        ) : (
          <div className="apple-card rounded-3xl p-10 text-center text-sm text-[#86868b]">
            该硬件在当前类别下暂无流畅/紧凑运行的推荐模型。
          </div>
        )}
      </section>
    </div>
  );
}
