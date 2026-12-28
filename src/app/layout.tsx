import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "华夏剧典",
  description: "沿朝代时间轴看剧，按历史人物、历史事件查找相关剧集和集数。",
  applicationName: "华夏剧典",
  openGraph: {
    title: "华夏剧典",
    description: "沿朝代时间轴看剧，按历史人物、历史事件查找相关剧集和集数。",
    type: "website",
  },
  icons: {
    icon: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">{children}</body>
    </html>
  );
}
