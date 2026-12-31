import type { Metadata } from "next";
import { ModelsView } from "@/components/models/ModelsView";

export const metadata: Metadata = {
  title: "开源 AI 模型库",
  description: "按显存、国产模型、深度思考、参数量与场景实时筛选 100+ 款本地开源大模型，查看量化显存需求与生成速度。",
};

export default function ModelsPage() {
  return <ModelsView />;
}
