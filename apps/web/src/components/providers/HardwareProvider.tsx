"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  applyOverrides,
  detectHardware,
  getDeviceOverrides,
  getDisplayName,
  getHardwareOverrides,
  saveHardwareOverrides,
  usesUnifiedMemory,
  type HardwareInfo,
  type HardwareOverrides,
} from "@vramlens/compatibility";
import { GlassSurfaceProvider } from "@/components/liquid-glass";
import type { Lang } from "@/lib/i18n";

export type ThemeMode = "light" | "dark";

const FALLBACK_HW: HardwareInfo = {
  gpuRenderer: null,
  gpuVendor: null,
  gpuCores: 4608,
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
  deviceName: "RTX 5060 Ti 16GB",
};

interface HardwareContextValue {
  hardware: HardwareInfo;
  detected: HardwareInfo | null;
  overrides: HardwareOverrides;
  detecting: boolean;
  displayName: string;
  isUnified: boolean;
  memoryBudgetGB: number;
  memoryBudgetLabel: string;
  selectDevice: (deviceKey: string, extraRamGB?: number) => void;
  setVramOrRam: (gb: number) => void;
  setSystemRam: (gb: number) => void;
  setGpuCount: (count: number) => void;
  resetToDetected: () => void;
  theme: ThemeMode;
  toggleTheme: () => void;
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
}

const HardwareContext = createContext<HardwareContextValue | null>(null);

const THEME_KEY = "local-ai-calc-theme";
const LANG_KEY = "local-ai-calc-lang";

export function HardwareProvider({ children }: { children: ReactNode }) {
  const [detected, setDetected] = useState<HardwareInfo | null>(null);
  const [overrides, setOverrides] = useState<HardwareOverrides>({});
  const [detecting, setDetecting] = useState(true);
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [lang, setLangState] = useState<Lang>("zh");

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem(THEME_KEY) as ThemeMode | null;
      const initialTheme: ThemeMode = savedTheme === "dark" ? "dark" : "light";
      setTheme(initialTheme);
      document.documentElement.classList.toggle("dark", initialTheme === "dark");

      const savedLang = localStorage.getItem(LANG_KEY) as Lang | null;
      const initialLang: Lang = savedLang === "en" ? "en" : "zh";
      setLangState(initialLang);
      document.documentElement.lang = initialLang === "zh" ? "zh-CN" : "en";

      setOverrides(getHardwareOverrides());
    } catch {
      document.documentElement.classList.remove("dark");
    }

    let alive = true;
    detectHardware({ cpuBenchmark: "auto" })
      .then((info) => {
        if (!alive) return;
        setDetected(info);
        setDetecting(false);
      })
      .catch(() => {
        if (!alive) return;
        setDetected(FALLBACK_HW);
        setDetecting(false);
      });

    return () => {
      alive = false;
    };
  }, []);

  const hardware = useMemo(() => {
    const base = detected ?? FALLBACK_HW;
    const applied = applyOverrides(base, overrides);
    if (!overrides.device && applied.estimatedVRAM === null && applied.totalUsableRAM === null) {
      return FALLBACK_HW;
    }
    return applied;
  }, [detected, overrides]);

  const commitOverrides = useCallback((next: HardwareOverrides) => {
    setOverrides(next);
    saveHardwareOverrides(next);
  }, []);

  const selectDevice = useCallback(
    (deviceKey: string, extraRamGB?: number) => {
      const preset = getDeviceOverrides(deviceKey);
      if (!preset) return;
      const merged: HardwareOverrides = {
        ...preset,
        ...(extraRamGB ? { ramGB: extraRamGB } : {}),
        gpuCount: 1,
      };
      commitOverrides(merged);
    },
    [commitOverrides],
  );

  const setVramOrRam = useCallback(
    (gb: number) => {
      const unified = usesUnifiedMemory(hardware);
      const next: HardwareOverrides = {
        ...overrides,
        ramGB: gb,
        ...(unified ? { estimatedVRAM: null } : { estimatedVRAM: gb }),
      };
      commitOverrides(next);
    },
    [hardware, overrides, commitOverrides],
  );

  const setSystemRam = useCallback(
    (gb: number) => {
      commitOverrides({ ...overrides, systemRAM: gb });
    },
    [overrides, commitOverrides],
  );

  const setGpuCount = useCallback(
    (count: number) => {
      commitOverrides({ ...overrides, gpuCount: count });
    },
    [overrides, commitOverrides],
  );

  const resetToDetected = useCallback(() => {
    commitOverrides({});
  }, [commitOverrides]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ThemeMode = prev === "dark" ? "light" : "dark";
      document.documentElement.classList.toggle("dark", next === "dark");
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {}
      return next;
    });
  }, []);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    document.documentElement.lang = next === "zh" ? "zh-CN" : "en";
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {}
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === "zh" ? "en" : "zh");
  }, [lang, setLang]);

  const isUnified = usesUnifiedMemory(hardware);
  const displayName = getDisplayName(hardware);
  const count = hardware.gpuCount && hardware.gpuCount > 1 ? hardware.gpuCount : 1;
  const totalVram = isUnified
    ? hardware.totalUsableRAM ?? hardware.ramGB ?? 16
    : (hardware.estimatedVRAM ?? hardware.ramGB ?? 16) * count;
  const memoryBudgetGB = isUnified ? Math.round(totalVram * 0.75 * 10) / 10 : totalVram;
  const memoryBudgetLabel =
    lang === "zh"
      ? isUnified
        ? `${totalVram} GB 统一内存`
        : `${count > 1 ? `${count}×` : ""}${totalVram} GB 显存`
      : isUnified
        ? `${totalVram} GB Unified`
        : `${count > 1 ? `${count}×` : ""}${totalVram} GB VRAM`;

  const value = useMemo<HardwareContextValue>(
    () => ({
      hardware,
      detected,
      overrides,
      detecting,
      displayName,
      isUnified,
      memoryBudgetGB,
      memoryBudgetLabel,
      selectDevice,
      setVramOrRam,
      setSystemRam,
      setGpuCount,
      resetToDetected,
      theme,
      toggleTheme,
      lang,
      setLang,
      toggleLang,
    }),
    [
      hardware,
      detected,
      overrides,
      detecting,
      displayName,
      isUnified,
      memoryBudgetGB,
      memoryBudgetLabel,
      selectDevice,
      setVramOrRam,
      setSystemRam,
      setGpuCount,
      resetToDetected,
      theme,
      toggleTheme,
      lang,
      setLang,
      toggleLang,
    ],
  );

  return (
    <HardwareContext.Provider value={value}>
      <GlassSurfaceProvider surface="hybrid">{children}</GlassSurfaceProvider>
    </HardwareContext.Provider>
  );
}

export function useHardware() {
  const ctx = useContext(HardwareContext);
  if (!ctx) throw new Error("useHardware must be used within HardwareProvider");
  return ctx;
}
