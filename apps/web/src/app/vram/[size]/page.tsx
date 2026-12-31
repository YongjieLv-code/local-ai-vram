import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { VramTierView } from "@/components/vram/VramTierView";
import { SITE } from "@/config/site";

export function generateStaticParams() {
  return SITE.vramTiers.map((gb) => ({ size: `${gb}gb` }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ size: string }>;
}): Promise<Metadata> {
  const { size } = await params;
  const gb = Number.parseInt(size, 10);
  if (!Number.isFinite(gb)) return { title: "显存专题" };
  return {
    title: `${gb}GB 显存能跑什么本地 AI 大模型？`,
    description: `全面盘点 ${gb}GB 显存或统一内存可本地流畅运行的 DeepSeek、Qwen、GLM、Gemma、FLUX 与视频模型清单及速度估算。`,
  };
}

export default async function VramTierPage({
  params,
}: {
  params: Promise<{ size: string }>;
}) {
  const { size } = await params;
  const gb = Number.parseInt(size, 10);
  if (!SITE.vramTiers.includes(gb as (typeof SITE.vramTiers)[number])) notFound();
  return <VramTierView vramGB={gb} />;
}
