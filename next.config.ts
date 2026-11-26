import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every page reads live data from the database (catalogue edits, stock, carts,
  // orders), so pages are rendered per request instead of being prerendered with
  // Cache Components.
  cacheComponents: false,
  experimental: {
    serverActions: {
      // Admin product image uploads: 4 MB per save, under Vercel's 4.5 MB request limit.
      bodySizeLimit: "4.5mb",
    },
  },
  turbopack: {
    // Pin the workspace root: a stray package-lock.json in the home folder must not be treated as the root.
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
