import type { Metadata } from "next";
import { DevicesView } from "@/components/devices/DevicesView";

export const metadata: Metadata = {
  title: "AI 算力硬件库",
  description: "浏览 NVIDIA RTX 50/40/30、AMD Radeon、Apple Silicon M1-M4、Intel 锐炫及 Jetson 等全系列硬件显存带宽与本地 AI 模型兼容报告。",
};

export default function DevicesPage() {
  return <DevicesView />;
}
