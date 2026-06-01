import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Public routes resolve slugs at runtime from sample-content (and later
  // Convex), so href strings cannot be statically verified. Turn off typed
  // routes rather than scatter `as Route` casts across every Link.
  typedRoutes: false,
};

export default nextConfig;
