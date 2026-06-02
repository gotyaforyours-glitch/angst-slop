import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { configured } from "@/lib/cms-env";

const isClerkConfigured =
  configured(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) &&
  configured(process.env.CLERK_SECRET_KEY);

const proxy = isClerkConfigured
  ? clerkMiddleware()
  : function proxyWithoutClerk() {
      return NextResponse.next();
    };

export default proxy;

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/(.*)",
  ],
};
