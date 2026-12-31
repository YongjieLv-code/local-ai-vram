"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { getActiveParamsBillions, getMemoryProfile, models } from "@vramlens/models";
import {
  GRADES,
  applyOverrides,
  evaluateModelComplete,
  getDeviceOverrides,
  type HardwareInfo,
} from "@vramlens/compatibility";
import { GlassTabs } from "@/components/liquid-glass";
import { RangeSlider } from "@/components/liquid-glass/controls/RangeSlider";
import { Switch } from "@/components/liquid-glass/controls/Switch";
import { DevicePickerSelect, type PickerOption } from "@/components/shared/DevicePickerSelect";
import { useHardware } from "@/components/providers/HardwareProvider";
import { getDefaultQuant, getDeviceListings, recommendationModels } from "@/lib/catalog";
import { STATUS_META, formatDeviceMemory } from "@/lib/i18n";

function keyToHardware(key: string): HardwareInfo {
  const base: HardwareInfo = {
    gpuRenderer: null,
    gpuVendor: null,
    gpuCores: null,
    ramGB: 16,
    estimatedVRAM: 16,
    memoryBandwidth: 448,
    systemRAM: 32,
    deviceMemoryRaw: null,
    webgpu: true,
    webgpuDevice: null,
    webgpuArch: null,
    isAppleSilicon: false,
    isUnifiedMemory: false,
    isSbc: false,
    gpuCount: 1,
    totalUsableRAM: 16,
    platform: null,
    cpuBenchmark: null,
    isMobile: false,
    deviceName: key,
  };
  const preset = getDeviceOverrides(key);
  return preset ? applyOverrides(base, preset) : base;
}

const QUANT_BPP: Record<string, { label: string; bpp: number }> = {
  Q2_K: { label: "Q2_K", bpp: 0.3125 },
  Q4_K_M: { label: "Q4_K_M", bpp: 0.5 },
  Q6_K: { label: "Q6_K", bpp: 0.75 },
  Q8_0: { label: "Q8_0", bpp: 1.0 },
  F16: { label: "F16", bpp: 2.0 },
};

const CUSTOM_PARAM_STOPS = [1.5, 3, 7, 9, 14, 24, 32, 70, 120, 235, 405, 671];

export function CompareView() {
  const { theme, lang } = useHardware();
  const zh = lang === "zh";

  const devices = useMemo(() => getDeviceListings(), []);
  const options = useMemo<PickerOption[]>(
    () =>
      devices.map((d) => ({
        value: d.key,
        label: d.name,
        sublabel: `${formatDeviceMemory(d, lang)} · ${d.bandwidth} GB/s`,
        group: zh ? d.categoryZh : d.category,
      })),
    [devices, lang, zh],
  );

  const [keyA, setKeyA] = useState("gpu:RTX 4090D");
  const [keyB, setKeyB] = useState("apple:m4 max");
  const [combineMacs, setCombineMacs] = useState(false);

  const [customParamIdx, setCustomParamIdx] = useState(6);
  const [customQuant, setCustomQuant] = useState("Q4_K_M");

  const hwA = useMemo(() => keyToHardware(keyA), [keyA]);
  const hwB = useMemo(() => keyToHardware(keyB), [keyB]);
  const bothApple = hwA.isAppleSilicon && hwB.isAppleSilicon;

  const combinedHw = useMemo<HardwareInfo | null>(() => {
    if (!bothApple || !combineMacs) return null;
    const totalRam = (hwA.totalUsableRAM ?? 0) + (hwB.totalUsableRAM ?? 0);
    const effectiveBw = Math.round(
      Math.min(hwA.memoryBandwidth ?? 400, hwB.memoryBandwidth ?? 400) * 1.45,
    );
    return {
      ...hwA,
      ramGB: totalRam,
      totalUsableRAM: totalRam,
      memoryBandwidth: effectiveBw,
      deviceName: `${hwA.deviceName} + ${hwB.deviceName}`,
    };
  }, [bothApple, combineMacs, hwA, hwB]);

  const compareModels = useMemo(() => {
    const priorityIds = [
      "qwen3.5-9b",
      "deepseek-r1-14b",
      "gemma4-26b-a4b-it",
      "qwen3-32b",
      "qwen3.6-35b-a3b",
      "llama3.3-70b",
      "qwen3-235b-a22b",
      "deepseek-r1",
      "flux2-dev",
      "wan2.2-ti2v-5b",
    ];
    const picked = priorityIds
      .map((id) => models.find((m) => m.id === id))
      .filter((m): m is NonNullable<typeof m> => Boolean(m));
    if (picked.length >= 8) return picked;
    return recommendationModels.slice(0, 10).map((r) => r.model);
  }, []);

  const customParams = CUSTOM_PARAM_STOPS[customParamIdx] ?? 32;
  const customBpp = QUANT_BPP[customQuant]?.bpp ?? 0.5;
  const customVram =
    Math.round(Math.max(((customParams * 1e9 * customBpp) / 1024 ** 3) * 1.1 + 0.5, 0.5) * 10) / 10;

  const customEvalA = evaluateModelComplete(customVram, combinedHw ?? hwA, customParams);
  const customEvalB = evaluateModelComplete(customVram, hwB, customParams);
  const accent = theme === "dark" ? "#0a84ff" : "#0071e3";

  return (
    <div className="space-y-10">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight text-[#1d1d1f] sm:text-4xl dark:text-[#f5f5f7]">
          {zh ? "硬件对比与显存速算" : "Compare Hardware & VRAM Calculator"}
        </h1>
        <p className="text-[15px] text-[#6e6e73] dark:text-[#a1a1a6]">
          {zh
            ? "并排比较两套硬件的大模型推理表现，支持双 Mac 雷电互联与任意参数量显存估算。"
            : "Compare two GPUs or Macs side by side, combine two Apple Silicon Macs, or estimate any custom parameter size."}
        </p>
      </div>

      <section className="apple-card rounded-3xl p-6 sm:p-8">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
                {zh ? "硬件 A" : "Device A"}
              </span>
              <span className="tabular-nums text-[#86868b]">
                {hwA.isAppleSilicon
                  ? `${hwA.totalUsableRAM}G ${zh ? "统一内存" : "Unified"}`
                  : `${hwA.estimatedVRAM ?? hwA.ramGB}G ${zh ? "显存" : "VRAM"}`}{" "}
                · {hwA.memoryBandwidth ?? "?"} GB/s
              </span>
            </div>
            <DevicePickerSelect
              value={keyA}
              options={options}
              searchPlaceholder={zh ? "搜索显卡或 Mac" : "Search GPU or Mac"}
              onChange={setKeyA}
            />
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
                {zh ? "硬件 B" : "Device B"}
              </span>
              <span className="tabular-nums text-[#86868b]">
                {hwB.isAppleSilicon
                  ? `${hwB.totalUsableRAM}G ${zh ? "统一内存" : "Unified"}`
                  : `${hwB.estimatedVRAM ?? hwB.ramGB}G ${zh ? "显存" : "VRAM"}`}{" "}
                · {hwB.memoryBandwidth ?? "?"} GB/s
              </span>
            </div>
            <DevicePickerSelect
              value={keyB}
              options={options}
              searchPlaceholder={zh ? "搜索显卡或 Mac" : "Search GPU or Mac"}
              onChange={setKeyB}
            />
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-black/[0.06] pt-5 dark:border-white/[0.08]">
          <Switch
            size="sm"
            theme={theme}
            color={accent}
            disabled={!bothApple}
            checked={bothApple && combineMacs}
            onChange={setCombineMacs}
            label={
              zh
                ? "双 Mac 雷电互联（合并两台 Apple Silicon 统一内存，各预留 25% 给系统）"
                : "Combine two Apple Silicon Macs (25% OS memory reserve per host)"
            }
          />
          {!bothApple && (
            <span className="text-xs text-[#86868b]">
              {zh ? "选择两款 Apple Silicon 后可启用" : "Select two Apple Silicon chips to enable"}
            </span>
          )}
        </div>
      </section>

      <section className="apple-card space-y-6 rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
              {zh ? "自定义参数显存速算" : "Custom Model Parameter Calculator"}
            </h2>
            <p className="mt-0.5 text-xs text-[#86868b]">
              {zh
                ? "快速测算任意未收录的新开源模型在两套硬件上的可行性"
                : "Quickly estimate VRAM and speed for any uncatalogued model"}
            </p>
          </div>
          <GlassTabs
            aria-label={zh ? "量化精度" : "Quantization"}
            size="sm"
            value={customQuant}
            onValueChange={setCustomQuant}
            options={Object.entries(QUANT_BPP).map(([k, v]) => ({ value: k, label: v.label }))}
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6">
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="text-[#86868b]">{zh ? "总参数量" : "Parameter Count"}</span>
              <span className="font-semibold tabular-nums text-[#0071e3] dark:text-[#0a84ff]">
                {customParams}B · {zh ? `约需 ${customVram} GB` : `~${customVram} GB VRAM`}
              </span>
            </div>
            <RangeSlider
              label=""
              showValue={false}
              theme={theme}
              color={accent}
              size="md"
              min={0}
              max={CUSTOM_PARAM_STOPS.length - 1}
              step={1}
              value={customParamIdx}
              onChange={setCustomParamIdx}
            />
            <div className="flex justify-between text-[11px] tabular-nums text-[#86868b]">
              <span>1.5B</span>
              <span>14B</span>
              <span>32B</span>
              <span>70B</span>
              <span>235B</span>
              <span>671B</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 lg:col-span-6">
            <div className="apple-inset rounded-2xl p-4">
              <div className="truncate text-xs text-[#86868b]">
                {combinedHw ? combinedHw.deviceName : hwA.deviceName}
              </div>
              <div className="mt-2 flex items-baseline justify-between tabular-nums">
                <span
                  className="text-2xl font-bold"
                  style={{ color: GRADES[customEvalA.grade].color }}
                >
                  {customEvalA.grade}
                </span>
                <span className="text-xs font-medium text-[#1d1d1f] dark:text-[#f5f5f7]">
                  {customEvalA.toksPerSec !== null
                    ? `~${customEvalA.toksPerSec} tok/s`
                    : STATUS_META[lang][customEvalA.status].label}
                </span>
              </div>
            </div>

            <div className="apple-inset rounded-2xl p-4">
              <div className="truncate text-xs text-[#86868b]">{hwB.deviceName}</div>
              <div className="mt-2 flex items-baseline justify-between tabular-nums">
                <span
                  className="text-2xl font-bold"
                  style={{ color: GRADES[customEvalB.grade].color }}
                >
                  {customEvalB.grade}
                </span>
                <span className="text-xs font-medium text-[#1d1d1f] dark:text-[#f5f5f7]">
                  {customEvalB.toksPerSec !== null
                    ? `~${customEvalB.toksPerSec} tok/s`
                    : STATUS_META[lang][customEvalB.status].label}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
          {zh ? "代表模型对比" : "Representative Models"}
        </h2>

        <div className="apple-card overflow-x-auto rounded-3xl">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-black/[0.06] text-xs text-[#86868b] dark:border-white/[0.08]">
                <th className="px-5 py-3.5 font-medium">{zh ? "模型" : "Model"}</th>
                <th className="px-5 py-3.5 font-medium">{zh ? "显存需求" : "VRAM Needed"}</th>
                <th className="px-5 py-3.5 font-medium text-[#1d1d1f] dark:text-[#f5f5f7]">
                  {combinedHw ? `${zh ? "双 Mac 互联" : "Dual Mac"} (${combinedHw.totalUsableRAM}G)` : hwA.deviceName}
                </th>
                <th className="px-5 py-3.5 font-medium text-[#1d1d1f] dark:text-[#f5f5f7]">
                  {hwB.deviceName}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {compareModels.map((m) => {
                const q = getDefaultQuant(m);
                const opts = {
                  activeParamsBillions: getActiveParamsBillions(m),
                  memoryProfile: getMemoryProfile(m),
                };
                const evA = evaluateModelComplete(q.vramGB, combinedHw ?? hwA, m.paramsBillions, opts);
                const evB = evaluateModelComplete(q.vramGB, hwB, m.paramsBillions, opts);
                return (
                  <tr key={m.id} className="transition hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                    <td className="px-5 py-3.5">
                      <Link
                        href={`/model/${m.id}`}
                        className="font-medium text-[#1d1d1f] hover:text-[#0071e3] dark:text-[#f5f5f7] dark:hover:text-[#0a84ff]"
                      >
                        {m.name}
                      </Link>
                      <div className="text-[11px] tabular-nums text-[#86868b]">
                        {m.params}
                        {m.architecture === "moe" && m.activeParams ? ` · ${m.activeParams}` : ""}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs tabular-nums text-[#6e6e73] dark:text-[#a1a1a6]">
                      {q.vramGB} GB ({q.name})
                    </td>
                    <td className="px-5 py-3.5 tabular-nums">
                      <div className="flex items-center gap-2">
                        <span
                          className="inline-flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold"
                          style={{
                            backgroundColor: `${GRADES[evA.grade].color}18`,
                            color: GRADES[evA.grade].color,
                          }}
                        >
                          {evA.grade}
                        </span>
                        <span className="text-xs">
                          {evA.toksPerSec !== null ? `~${evA.toksPerSec} tok/s` : STATUS_META[lang][evA.status].label}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 tabular-nums">
                      <div className="flex items-center gap-2">
                        <span
                          className="inline-flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold"
                          style={{
                            backgroundColor: `${GRADES[evB.grade].color}18`,
                            color: GRADES[evB.grade].color,
                          }}
                        >
                          {evB.grade}
                        </span>
                        <span className="text-xs">
                          {evB.toksPerSec !== null ? `~${evB.toksPerSec} tok/s` : STATUS_META[lang][evB.status].label}
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
