import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { isCmsConfigured } from "@/lib/cms-env";

const proxy = isCmsConfigured()
  ? clerkMiddleware()
  : function proxyWithoutClerk() {
      return NextResponse.next();
    };

export default proxy;

export const config = {
  matcher: ["/admin/:path*"],
};
