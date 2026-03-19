import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@stagepass/ui", "@stagepass/validators"],
};

export default nextConfig;
