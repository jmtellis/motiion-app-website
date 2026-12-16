import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { LoginForm } from "@/components/auth/login-form";
import { CenteredAuthShell } from "@/components/auth/CenteredAuthShell";
import { getCurrentUserProfile, getProfileDestination } from "@/lib/auth/session";
import { isOnboardingComplete } from "@/lib/auth/profile";
import { safeAuthReturnPath } from "@/lib/auth/redirects";

function LoginFormFallback() {
  return (
    <div className="signup-split-form__body">
      <p className="signup-split-form__subtitle">Loading sign-in…</p>
    </div>
  );
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const profile = await getCurrentUserProfile();

  const destination = safeAuthReturnPath((await searchParams).next);
  if (profile?.accountType) {
    if (destination) {
      if (destination.startsWith("/team-invite/") || isOnboardingComplete(profile)) redirect(destination);
      redirect(`/auth/continue?next=${encodeURIComponent(destination)}`);
    }
    redirect(getProfileDestination(profile));
  }
  // Older iOS installs may have cached the association before /industry/application was added.
  // The existing app entry checks the signed-in account and never grants approval.
  const offerApp = destination === "/industry/application"
    && /iPhone|iPad|iPod/i.test((await headers()).get("user-agent") ?? "");
  return (
    <CenteredAuthShell showLogo mode="login" {...(offerApp ? {
      title: "Your industry application",
      subtitle: "Open the app or sign in here with the account you used to apply.",
      showAlternateAuth: false,
    } : {})}>
      {offerApp && (
        <div className="signup-split-form__body">
          <a className="btn-primary" href="motiion://industry/approved">Open Motiion</a>
          <p className="signup-split-form__subtitle text-center">or continue on the web</p>
        </div>
      )}
      <Suspense fallback={<LoginFormFallback />}>
        <LoginForm />
      </Suspense>
    </CenteredAuthShell>
  );
}
