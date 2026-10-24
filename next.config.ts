import type { NextConfig } from "next";

// Where the Express API runs. Server-side only (not NEXT_PUBLIC_).
const API_URL = process.env.API_URL ?? "http://localhost:4000";

const nextConfig: NextConfig = {
  // Proxy /api/* to the Express API so the browser sees one origin
  // (localhost:3000). The session cookie then belongs to this site and is sent
  // on every request without any cross-origin cookie setup.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/api/:path*` }];
  },
  experimental: {
    agentFeedback: true,
    // Requests through the /api rewrite are buffered up to this size (default
    // 10 MB) and silently cut off after it, which made a 10 MB upload (+ the
    // multipart wrapper) hang until the 30 s proxy timeout. The API enforces
    // the real 10 MB file limit itself (middleware/upload.ts).
    proxyClientMaxBodySize: "11mb",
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
};

export default nextConfig;
