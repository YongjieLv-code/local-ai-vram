import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DeviceDetailView } from "@/components/devices/DeviceDetailView";
import { formatDeviceMemoryZh, getDeviceListings } from "@/lib/catalog";

export function generateStaticParams() {
  return getDeviceListings().map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const device = getDeviceListings().find((d) => d.slug === slug);
  if (!device) return { title: "硬件未找到" };
  return {
    title: `${device.name} 本地 AI 模型兼容报告`,
    description: `${device.name}（${formatDeviceMemoryZh(device)}，${device.bandwidth} GB/s 带宽）可本地运行的 DeepSeek、Qwen、GLM、FLUX 等开源大模型速度与显存评测。`,
  };
}

export default async function DeviceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const device = getDeviceListings().find((d) => d.slug === slug);
  if (!device) notFound();
  return <DeviceDetailView device={device} />;
}
