import type { NextConfig } from "next";

// No GitHub Pages o site fica em /nome-do-repositorio (definido no workflow)
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  experimental: { agentUpgrade: "security" },
  transpilePackages: ["@flowtcc/shared"],
  output: "export",
  trailingSlash: true,
  basePath,
  images: { unoptimized: true },
};

export default nextConfig;
