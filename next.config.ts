import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // partialPrefetching is off on purpose: with it on, the first visit to an
  // unknown URL streams the page shell with status 200 before notFound() runs.
  // Without it, that first request waits for the render and gets a real 404.
  reactCompiler: true,
  experimental: {
    // Image uploads go through a server action. The browser shrinks photos
    // first; 4.5 MB is also Vercel's own request limit.
    serverActions: { bodySizeLimit: "4.5mb" },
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
