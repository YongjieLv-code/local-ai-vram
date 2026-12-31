"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Search } from "lucide-react";
import { GlassTabs } from "@/components/liquid-glass";
import { useHardware } from "@/components/providers/HardwareProvider";
import { formatDeviceMemoryZh, getDeviceListings, type DeviceListing } from "@/lib/catalog";

type VendorTab = "all" | "nvidia" | "apple" | "amd" | "intel" | "mobile" | "sbc";

function matchesVendor(d: DeviceListing, tab: VendorTab): boolean {
  if (tab === "all") return true;
  if (tab === "apple") return d.category === "Apple Silicon";
  if (tab === "nvidia") return d.category.startsWith("NVIDIA");
  if (tab === "amd") return d.category.startsWith("AMD");
  if (tab === "intel") return d.category.startsWith("Intel");
  if (tab === "mobile") return d.category === "Mobile";
  return d.category === "SBC / Embedded";
}

export function DevicesView() {
  const { overrides, selectDevice } = useHardware();
  const [vendor, setVendor] = useState<VendorTab>("all");
  const [query, setQuery] = useState("");

  const allDevices = useMemo(() => getDeviceListings(), []);

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const map = new Map<string, DeviceListing[]>();
    for (const d of allDevices) {
      if (!matchesVendor(d, vendor)) continue;
      if (q && !`${d.name} ${d.categoryZh} ${d.category} ${d.slug}`.toLowerCase().includes(q)) {
        continue;
      }
      const list = map.get(d.categoryZh) ?? [];
      list.push(d);
      map.set(d.categoryZh, list);
    }
    return [...map.entries()];
  }, [allDevices, vendor, query]);

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight text-[#1d1d1f] sm:text-4xl dark:text-[#f5f5f7]">
          硬件规格库
        </h1>
        <p className="text-[15px] text-[#6e6e73] dark:text-[#a1a1a6]">
          收录 {allDevices.length} 款常见 GPU、Apple Silicon、移动端芯片与嵌入式开发板规格。
        </p>
      </div>

      <div className="apple-card flex flex-col gap-4 rounded-3xl p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="overflow-x-auto pb-1">
          <GlassTabs<VendorTab>
            aria-label="硬件阵营"
            size="sm"
            value={vendor}
            onValueChange={setVendor}
            options={[
              { value: "all", label: "全部" },
              { value: "nvidia", label: "NVIDIA" },
              { value: "apple", label: "Apple" },
              { value: "amd", label: "AMD" },
              { value: "intel", label: "Intel" },
              { value: "mobile", label: "移动端" },
              { value: "sbc", label: "嵌入式" },
            ]}
          />
        </div>

        <div className="relative sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868b]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索 RTX 5090D、M4 Max..."
            className="h-9 w-full rounded-xl bg-[#f5f5f7] pl-9 pr-3 text-[13px] text-[#1d1d1f] outline-none placeholder:text-[#86868b] focus:ring-2 focus:ring-[#0071e3]/35 dark:bg-[#2c2c2e] dark:text-[#f5f5f7]"
          />
        </div>
      </div>

      <div className="space-y-10">
        {grouped.map(([categoryZh, list]) => (
          <section key={categoryZh} className="space-y-3.5">
            <div className="flex items-baseline justify-between">
              <h2 className="text-lg font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
                {categoryZh}
              </h2>
              <span className="text-xs tabular-nums text-[#86868b]">{list.length} 款</span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((d) => {
                const isSelected = overrides.device === d.key;
                return (
                  <div
                    key={d.key}
                    className={`apple-card apple-card-interactive flex items-center justify-between gap-3 rounded-2xl p-4 ${
                      isSelected ? "ring-2 ring-[#0071e3] dark:ring-[#0a84ff]" : ""
                    }`}
                  >
                    <Link href={`/device/${d.slug}`} className="min-w-0 flex-1 group">
                      <div className="truncate text-[15px] font-semibold text-[#1d1d1f] transition group-hover:text-[#0071e3] dark:text-[#f5f5f7] dark:group-hover:text-[#0a84ff]">
                        {d.name}
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-xs tabular-nums text-[#86868b]">
                        <span>{formatDeviceMemoryZh(d)}</span>
                        <span>·</span>
                        <span>{d.bandwidth} GB/s</span>
                      </div>
                    </Link>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => selectDevice(d.key)}
                        className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition ${
                          isSelected
                            ? "bg-[#34c759]/15 text-[#248a3d] dark:text-[#30d158]"
                            : "bg-[#f5f5f7] text-[#1d1d1f] hover:bg-black/[0.08] dark:bg-[#2c2c2e] dark:text-[#f5f5f7] dark:hover:bg-white/[0.14]"
                        }`}
                      >
                        {isSelected ? (
                          <span className="inline-flex items-center gap-1">
                            <Check className="h-3 w-3" />
                            当前
                          </span>
                        ) : (
                          "选用"
                        )}
                      </button>
                      <Link
                        href={`/device/${d.slug}`}
                        aria-label={`查看 ${d.name}`}
                        className="rounded-full p-1.5 text-[#86868b] transition hover:text-[#0071e3] dark:hover:text-[#0a84ff]"
                      >
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
