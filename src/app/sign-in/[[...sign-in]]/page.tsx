import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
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
  );
}
