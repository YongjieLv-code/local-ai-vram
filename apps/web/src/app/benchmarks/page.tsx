import type { Metadata } from "next";
import { BenchmarkView } from "@/components/benchmarks/BenchmarkView";

export const metadata: Metadata = {
  title: "多网站大模型跑分榜",
  description:
    "聚合 LMArena、Artificial Analysis、SWE-bench Verified、LiveBench 2.0、GPQA Diamond、Image Arena 与 VBench 等多家评测网站数据，同屏对比闭源旗舰与本地开源 AI 模型跑分。",
};

export default function BenchmarksPage() {
  return <BenchmarkView />;
}
