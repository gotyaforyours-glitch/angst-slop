import { ClerkProvider, SignIn } from "@clerk/nextjs";
import { isClerkRuntimeUsable } from "@/lib/cms-env";

const clerkLocalization = {
  signIn: {
    start: {
      title: "Sign in to sorecandy",
      titleCombined: "Sign in to sorecandy",
      subtitle: "Use the author account to open the private workspace.",
      subtitleCombined: "Use the author account to open the private workspace.",
    },
  },
};

export default function SignInPage() {
  if (!isClerkRuntimeUsable()) {
    return (
      <main className="auth-page">
        <section className="empty-state">
          <h1 className="empty-state-title">Admin setup required</h1>
          <p className="empty-state-copy">
            Public reading stays open. The private workspace needs Clerk and
            the author allowlist before sign-in can start.
          </p>
        </section>
      </main>
    );
  }

  return (
    <ClerkProvider
      localization={clerkLocalization}
      publishableKey={process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY}
    >
      <main className="auth-page">
        <SignIn
          appearance={{
            elements: {
              footerAction: { display: "none" },
            },
          }}
          signUpUrl="/sign-in"
          transferable={false}
          withSignUp={false}
        />
      </main>
    </ClerkProvider>
  );
}
