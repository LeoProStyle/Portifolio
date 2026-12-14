import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    // O Portifolio tem o próprio package-lock; sem isto o Next usaria a pasta dele como raiz.
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  experimental: {
    // Imagens de até 3 MB, com folga para o multipart. A Vercel corta em 4,5 MB.
    serverActions: { bodySizeLimit: "3500kb" },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
