import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["docmarrow"],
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
