import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Security
  poweredByHeader: false,

  // Performance: Enable React strict mode for development
  reactStrictMode: true,

  // Performance: Compress responses (enabled by default, explicit for clarity)
  compress: true,

  // Performance: Optimize server-side rendering with Node.js native streams
  // (Next.js 16.3 uses Node.js native streams by default for SSR)

  // Performance: Generate standalone output for self-hosting
  // output: 'standalone', // Uncomment for Docker/self-hosted deployments

  // Image optimization
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 60,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },

  // Experimental features (Next.js 16.3)
  // experimental: {
  //   optimizePackageImports: ['lucide-react', 'date-fns', 'lodash'],
  //   turbo: {
  //     // Turbopack rules
  //   },
  // },
};

export default nextConfig;
