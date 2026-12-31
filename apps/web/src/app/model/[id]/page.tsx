import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { models, getModelSummaryZh } from "@vramlens/models";
import { ModelDetailView } from "@/components/models/ModelDetailView";

export function generateStaticParams() {
  return models.map((m) => ({ id: m.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const model = models.find((m) => m.id === id);
  if (!model) return { title: "模型未找到" };
  return {
    title: `${model.name} 显存需求与本地部署指南`,
    description: getModelSummaryZh(model),
  };
}

export default async function ModelDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const model = models.find((m) => m.id === id);
  if (!model) notFound();
  return <ModelDetailView model={model} />;
}
