import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  output: "export",
  trailingSlash: true,
  // Static hosting never runs next-server. Keep page traces and compilation intact.
  outputFileTracingExcludes: { "next-server": ["node_modules/next/dist/**"] },
};

export default nextConfig;
