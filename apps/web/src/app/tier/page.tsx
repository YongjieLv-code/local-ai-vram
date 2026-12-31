import type { Metadata } from "next";
import { TierListView } from "@/components/tier/TierListView";

export const metadata: Metadata = {
  title: "S–F 模型适配天梯图生成器",
  description: "根据你的显卡或 Mac 实时生成开源 AI 大模型 S–F 适配天梯图，并支持一键导出高清 PNG 长图分享。",
};

export default function TierPage() {
  return <TierListView />;
}
