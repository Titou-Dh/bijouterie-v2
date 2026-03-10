import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Enable standalone only in Docker / CI (Linux), not on Windows dev machines
  // because Turbopack generates `[externals]` chunk names that are invalid on NTFS.
  ...(process.env.BUILD_STANDALONE === "true" ? { output: "standalone" } : {}),
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "2mb",
    },
  },
};

export default nextConfig;
