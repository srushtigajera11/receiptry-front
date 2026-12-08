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
  // The app starts at the dashboard (which sends signed-out users to /login)
  async redirects() {
    return [{ source: "/", destination: "/dashboard", permanent: false }];
  },
  // Baseline security headers for every page. The PDF preview iframe loads
  // our own /api/... URL (which may redirect to a signed storage URL) — framing
  // *other* sites' pages isn't needed, and nobody may frame ours.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  poweredByHeader: false,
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
