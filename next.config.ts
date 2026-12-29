import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pg", "sharp"],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
