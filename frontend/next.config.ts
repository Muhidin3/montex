import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin();

const devApiOrigin = process.env.DEV_API_ORIGIN;

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    if (devApiOrigin === undefined) {
      return [];
    }
    return [{ source: "/api/:path*", destination: `${devApiOrigin}/api/:path*` }];
  },
};

export default withNextIntl(nextConfig);
