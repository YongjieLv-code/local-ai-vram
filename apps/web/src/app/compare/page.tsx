import type { Metadata } from "next";
import { CompareView } from "@/components/compare/CompareView";

export const metadata: Metadata = {
  title: "硬件对比 & 双 Mac 拼机与自定义显存速算",
  description: "横向对比两张显卡或 Mac 的本地大模型运行速度，支持双 Mac 雷电互联估算与任意参数量/量化显存速算器。",
};

export default function ComparePage() {
  return <CompareView />;
}
