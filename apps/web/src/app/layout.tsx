import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { HardwareProvider } from "@/components/providers/HardwareProvider";
import { AppShell } from "@/components/layout/AppShell";
import { SITE } from "@/config/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: SITE.title,
    template: `%s · ${SITE.domainName}${SITE.domainTld}`,
  },
  description: SITE.description,
  keywords: [
    "本地部署大模型",
    "显存计算器",
    "大模型跑分对比",
    "Artificial Analysis",
    "GPQA",
    "DeepSeek 显存",
    "Qwen 显存",
    "RTX 4090D",
    "RTX 5090D",
    "Mac 本地跑 AI",
    "Ollama",
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body className="antialiased selection:bg-[#0071e3]/18 selection:text-[#0071e3] dark:selection:bg-[#0a84ff]/30 dark:selection:text-white">
        <HardwareProvider>
          <AppShell>{children}</AppShell>
        </HardwareProvider>
      </body>
    </html>
  );
}
