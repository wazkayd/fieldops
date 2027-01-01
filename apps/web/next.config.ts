import type { NextConfig } from "next";

const API_URL = process.env.API_URL ?? "http://localhost:8000";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  transpilePackages: ["@fieldops/api-types", "@fieldops/design-tokens"],

  /**
   * The browser only talks to this site; `/api/*` is forwarded to the API server.
   * That keeps the sign-in cookie first-party, and the API never has to accept
   * calls from other websites.
   */
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/:path*` }];
  },
};

export default nextConfig;
