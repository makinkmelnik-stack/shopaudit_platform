/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Self-contained build for Docker (only needed deps copied into the image).
  output: "standalone",
  // Proxy /api/* to the Express backend in dev so the frontend can use
  // same-origin relative URLs (avoids CORS during local development).
  async rewrites() {
    const backend = process.env.BACKEND_URL || "http://localhost:4000";
    return [{ source: "/api/:path*", destination: `${backend}/api/:path*` }];
  },
};

export default nextConfig;
