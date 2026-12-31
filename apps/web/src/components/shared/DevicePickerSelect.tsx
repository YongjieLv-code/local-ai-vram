"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";

export interface PickerOption {
  value: string;
  label: string;
  sublabel?: string;
  group: string;
}

interface DevicePickerSelectProps {
  value: string | null;
  options: PickerOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  onChange: (value: string) => void;
  className?: string;
}

export function DevicePickerSelect({
  value,
  options,
  placeholder = "切换硬件型号",
  searchPlaceholder = "搜索显卡或 Mac（如 4090D、M4 Max）",
  onChange,
  className = "",
}: DevicePickerSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selected = useMemo(
    () => options.find((o) => o.value === value) ?? null,
    [options, value],
  );

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const map = new Map<string, PickerOption[]>();
    for (const opt of options) {
      if (
        q &&
        !`${opt.label} ${opt.sublabel ?? ""} ${opt.group}`.toLowerCase().includes(q)
      ) {
        continue;
      }
      const list = map.get(opt.group) ?? [];
      list.push(opt);
      map.set(opt.group, list);
    }
    return [...map.entries()];
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => inputRef.current?.focus(), 20);
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-black/[0.1] bg-[#f5f5f7] px-3.5 text-left text-[13px] font-medium text-[#1d1d1f] transition hover:border-black/[0.2] dark:border-white/[0.12] dark:bg-[#2c2c2e] dark:text-[#f5f5f7] dark:hover:border-white/[0.25]"
      >
        <span className="truncate">{selected ? selected.label : placeholder}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#86868b] transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="apple-card absolute right-0 z-50 mt-2 w-full min-w-[290px] overflow-hidden rounded-2xl shadow-2xl">
          <div className="border-b border-black/[0.06] p-2.5 dark:border-white/[0.08]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#86868b]" />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="h-9 w-full rounded-lg bg-[#f5f5f7] pl-8.5 pr-3 text-[13px] text-[#1d1d1f] outline-none placeholder:text-[#86868b] dark:bg-[#2c2c2e] dark:text-[#f5f5f7]"
              />
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto p-1.5">
            {grouped.length === 0 ? (
              <div className="px-3 py-6 text-center text-xs text-[#86868b]">
                未找到匹配的硬件型号
              </div>
            ) : (
              grouped.map(([groupName, items]) => (
                <div key={groupName} className="mb-1.5 last:mb-0">
                  <div className="px-2.5 py-1 text-[11px] font-medium text-[#86868b]">
                    {groupName}
                  </div>
                  {items.map((opt) => {
                    const active = opt.value === value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          onChange(opt.value);
                          setOpen(false);
                          setQuery("");
                        }}
                        className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] transition ${
                          active
                            ? "bg-[#0071e3] text-white dark:bg-[#0a84ff]"
                            : "text-[#1d1d1f] hover:bg-black/[0.05] dark:text-[#f5f5f7] dark:hover:bg-white/[0.08]"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="truncate font-medium">{opt.label}</div>
                          {opt.sublabel && (
                            <div
                              className={`truncate text-[11px] tabular-nums ${
                                active ? "text-white/80" : "text-[#86868b]"
                              }`}
                            >
                              {opt.sublabel}
                            </div>
                          )}
                        </div>
                        {active && <Check className="h-4 w-4 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
