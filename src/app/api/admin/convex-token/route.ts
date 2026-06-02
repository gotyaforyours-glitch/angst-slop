import { auth, currentUser } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { issueCmsConvexToken } from "@/lib/cms-convex-token";
import { getCmsSetupStatus } from "@/lib/cms-env";

export async function POST() {
  const setup = getCmsSetupStatus();
  const session = await auth();
  let email: string | undefined;

  if (
    session.userId &&
    !setup.authorIds.includes(session.userId) &&
    setup.authorEmails.length > 0
  ) {
    const user = await currentUser();
    email = user?.primaryEmailAddress?.emailAddress;
  }

  const result = await issueCmsConvexToken({
    userId: session.userId,
    email,
    getToken: session.getToken,
    setup,
  });

  if (result.status !== 200) {
    return NextResponse.json(
      { error: result.error },
      {
        status: result.status,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }

  return NextResponse.json(
    { token: result.token },
    { headers: { "Cache-Control": "no-store" } },
  );
}
