import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Only while building the app. The living book stands on the right.
  devIndicators: { position: "bottom-left" },
  experimental: {
    // A whole book is sent at once when an author publishes it.
    serverActions: { bodySizeLimit: "4mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
