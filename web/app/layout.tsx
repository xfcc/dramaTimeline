import { SiteAnalytics } from "@/components/SiteAnalytics";
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  applicationName: "华夏剧典",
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
      <body className="antialiased">
        {children}
        <SiteAnalytics />
      </body>
    </html>
  );
}
