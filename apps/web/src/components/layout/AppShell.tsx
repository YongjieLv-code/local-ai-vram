"use client";

import { useMemo, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  GitCompareArrows,
  Globe,
  Layers,
  Moon,
  Sparkles,
  Sun,
} from "lucide-react";
import { GlassTabBar, type GlassTabBarItem } from "@/components/liquid-glass/glass-tab-bar";
import { useHardware } from "@/components/providers/HardwareProvider";
import { NAV_ITEMS, SITE, type NavTabValue } from "@/config/site";
import { SNAPSHOT_GENERATED_AT } from "@/lib/leaderboards";
import { NAV_LABELS } from "@/lib/i18n";

function PixelMark() {
  return (
    <svg viewBox="0 0 12 12" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
      <rect x="1" y="1" width="2.5" height="2.5" fill="#22c55e" />
      <rect x="1" y="4.75" width="2.5" height="2.5" fill="#16a34a" />
      <rect x="4.75" y="4.75" width="2.5" height="2.5" fill="#22c55e" />
      <rect x="8.5" y="4.75" width="2.5" height="2.5" fill="#4ade80" />
      <rect x="1" y="8.5" width="2.5" height="2.5" fill="#15803d" />
      <rect x="4.75" y="8.5" width="2.5" height="2.5" fill="#16a34a" />
    </svg>
  );
}

function resolveNavTab(pathname: string): NavTabValue {
  if (pathname.startsWith("/benchmarks") || pathname.startsWith("/tier")) return "benchmarks";
  if (pathname.startsWith("/models") || pathname.startsWith("/model/")) return "models";
  if (pathname.startsWith("/compare")) return "compare";
  return "home";
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const { theme, toggleTheme, lang, toggleLang, displayName, memoryBudgetLabel } = useHardware();

  const activeTab = resolveNavTab(pathname);
  const navLabels = NAV_LABELS[lang];

  const tabItems = useMemo<readonly GlassTabBarItem<NavTabValue>[]>(
    () => [
      { value: "home", label: navLabels.home, icon: <Sparkles className="h-[19px] w-[19px]" /> },
      { value: "benchmarks", label: navLabels.benchmarks, icon: <BarChart3 className="h-[19px] w-[19px]" /> },
      { value: "models", label: navLabels.models, icon: <Layers className="h-[19px] w-[19px]" /> },
      { value: "compare", label: navLabels.compare, icon: <GitCompareArrows className="h-[19px] w-[19px]" /> },
    ],
    [navLabels],
  );

  return (
    <div className="apple-canvas relative min-h-screen">
      {/* Minimal Apple Top Utility Bar: domain | updated status | nav + lang + theme */}
      <header className="sticky top-0 z-30 border-b border-black/[0.06] bg-[#f5f5f7]/80 backdrop-blur-xl dark:border-white/[0.08] dark:bg-black/80">
        <div className="mx-auto flex h-13 max-w-5xl items-center justify-between gap-4 px-5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              className="flex shrink-0 items-center gap-2 font-mono text-[15px] font-medium tracking-tight transition hover:opacity-75"
            >
              <PixelMark />
              <span>
                <span className="text-[#1d1d1f] dark:text-[#f5f5f7]">{SITE.domainName}</span>
                <span className="text-[#16a34a] dark:text-[#22c55e]">{SITE.domainTld}</span>
              </span>
            </Link>

            <span className="hidden h-3.5 w-px bg-black/[0.14] sm:inline-block dark:bg-white/[0.16]" />

            <Link
              href="/benchmarks"
              title={`${displayName} · ${memoryBudgetLabel}`}
              className="hidden items-center gap-1.5 font-mono text-xs text-[#86868b] transition hover:text-[#1d1d1f] sm:inline-flex dark:hover:text-[#f5f5f7]"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#22c55e]" />
              <span>updated {SNAPSHOT_GENERATED_AT}</span>
            </Link>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <span className="hidden max-w-[180px] truncate text-xs tabular-nums text-[#86868b] lg:inline-block">
              {displayName} · {memoryBudgetLabel}
            </span>

            <nav className="hidden items-center gap-5 text-[13px] text-[#6e6e73] sm:flex dark:text-[#a1a1a6]">
              {NAV_ITEMS.map((item) => {
                const active = activeTab === item.value;
                return (
                  <Link
                    key={item.value}
                    href={item.href}
                    className={`transition ${
                      active
                        ? "font-medium text-[#1d1d1f] dark:text-white"
                        : "hover:text-[#1d1d1f] dark:hover:text-white"
                    }`}
                  >
                    {navLabels[item.value]}
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={toggleLang}
                aria-label={lang === "zh" ? "Switch to English" : "切换为简体中文"}
                title={lang === "zh" ? "Switch to English" : "切换为简体中文"}
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-2.5 text-xs font-medium text-[#6e6e73] transition hover:bg-black/[0.06] hover:text-[#1d1d1f] dark:text-[#a1a1a6] dark:hover:bg-white/[0.1] dark:hover:text-white"
              >
                <Globe className="h-3.5 w-3.5" />
                <span>{lang === "zh" ? "EN" : "中文"}</span>
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={
                  theme === "dark"
                    ? lang === "zh"
                      ? "切换为浅色外观"
                      : "Switch to light mode"
                    : lang === "zh"
                      ? "切换为深色外观"
                      : "Switch to dark mode"
                }
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#6e6e73] transition hover:bg-black/[0.06] hover:text-[#1d1d1f] dark:text-[#a1a1a6] dark:hover:bg-white/[0.1] dark:hover:text-white"
              >
                {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl px-5 pt-10 pb-36 sm:px-6 sm:pt-14">{children}</main>

      {/* Minimal Quiet Footer */}
      <footer className="border-t border-black/[0.06] pb-32 pt-8 dark:border-white/[0.08]">
        <div className="mx-auto flex max-w-5xl flex-col gap-5 px-5 text-xs text-[#86868b] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="max-w-md leading-relaxed">
            {lang === "zh"
              ? "所有硬件检测与显存测算均在本地浏览器完成，不上传任何设备信息。跑分数据摘自 LMArena、Artificial Analysis、SWE-bench、LiveBench 与 VBench 公开榜单。"
              : "All hardware detection and VRAM calculations run locally in your browser—no data leaves your device. Benchmark snapshots sourced from LMArena, Artificial Analysis, SWE-bench, LiveBench & VBench."}
          </p>
          <div className="flex flex-wrap gap-x-3.5 gap-y-1.5 tabular-nums">
            {SITE.vramTiers.map((gb) => (
              <Link
                key={gb}
                href={`/vram/${gb}gb`}
                className="transition hover:text-[#1d1d1f] dark:hover:text-white"
              >
                {gb}GB
              </Link>
            ))}
          </div>
        </div>
      </footer>

      {/* Signature iOS 26 Floating Liquid Glass Dock */}
      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-40 flex justify-center px-3">
        <div className="pointer-events-auto">
          <GlassTabBar<NavTabValue>
            aria-label={lang === "zh" ? "底部导航" : "Navigation"}
            value={activeTab}
            items={tabItems}
            onValueChange={(next) => {
              const target = NAV_ITEMS.find((item) => item.value === next);
              if (target && target.href !== pathname) {
                router.push(target.href);
              }
            }}
          />
        </div>
      </div>
    </div>
  );
}
