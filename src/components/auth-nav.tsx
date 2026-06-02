"use client";

import { Show, SignInButton, UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { FoldedMark } from "@/components/icons";

type AuthNavProps = {
  clerkRuntimeUsable: boolean;
};

export function AuthNav({ clerkRuntimeUsable }: AuthNavProps) {
  if (!clerkRuntimeUsable) {
    return (
      <div className="auth-nav" aria-label="Account">
        <Link className="nav-link auth-action is-primary" href="/admin">
          Login
        </Link>
      </div>
    );
  }

  return (
    <div className="auth-nav" aria-label="Account">
      <Show when="signed-out">
        <SignInButton forceRedirectUrl="/admin" fallbackRedirectUrl="/admin">
          <button className="nav-link auth-action is-primary" type="button">
            Login
          </button>
        </SignInButton>
      </Show>
      <Show when="signed-in">
        <UserButton>
          <UserButton.MenuItems>
            <UserButton.Link
              href="/admin"
              label="Workspace"
              labelIcon={<FoldedMark size={16} />}
            />
          </UserButton.MenuItems>
        </UserButton>
      </Show>
    </div>
  );
}
