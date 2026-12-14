/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: process.env.NEXT_BUILD_DIR || ".next",
  ...(process.env.LOW_MEMORY_BUILD === "1" ? { experimental: { cpus: 1 } } : {}),
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [{
      source: "/showroom/full-fd48e48297/:path*",
      headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
    }];
  },
  images: {
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
