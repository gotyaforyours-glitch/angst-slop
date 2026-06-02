import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Public routes resolve slugs from the content data boundary, so href strings
  // cannot be statically verified. Turn off typed routes rather than scatter
  // `as Route` casts across every Link.
  typedRoutes: false,
};

export default nextConfig;
