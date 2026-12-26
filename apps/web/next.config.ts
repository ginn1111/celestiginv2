import type { NextConfig } from "next";

// FastAPI origin. Rewrites are fixed at build time, so production builds
// (scripts/deploy.sh, compose.prod.yaml) pass it to the build.
const apiOrigin = process.env.API_ORIGIN;

const nextConfig: NextConfig = {
  // Same-origin /api keeps the session cookie first-party and lets SSE pass through.
  async rewrites() {
    return apiOrigin
      ? [{ source: "/api/:path*", destination: `${apiOrigin}/api/:path*` }]
      : [];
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
