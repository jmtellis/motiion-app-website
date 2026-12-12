import { PurchaseConfirmation } from "@/components/billing/PurchaseConfirmation";
import { CheckPurchaseAgain } from "@/components/billing/CheckPurchaseAgain";
import { projectsCreateHref } from "@/lib/talent-buyers/projects-hub-constants";
import { SignOutButton } from "@/components/talent-buyers/dashboard/SignOutButton";
import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getStripeClient } from "@/lib/billing/stripe";
import { syncIndustrySubscription } from "@/lib/billing/sync-subscription";
import { getUserEntitlement } from "@/lib/billing/entitlement";

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export const dynamic = "force-dynamic";
export default async function IndustryCheckoutSuccessPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const sessionId = typeof params.session_id === "string" ? params.session_id : null;
  const db = await createServerSupabaseClient();
  const user = db ? (await db.auth.getUser()).data.user : null;
  if (!user) redirect(`/login?next=${encodeURIComponent(`/payments/industry-success${sessionId ? `?session_id=${sessionId}` : ""}`)}`);
  let wrongAccount = false;
  let active = false;
  let trialEnds: string | null = null;
  let error: string | null = null;
  try {
    const stripe = getStripeClient();
    if (sessionId) {
      if (!stripe || !sessionId.startsWith("cs_")) throw new Error("Checkout could not be verified.");
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      if (session.client_reference_id !== user.id) { wrongAccount = true; throw new Error("This checkout belongs to another account. Sign in with the account used at checkout."); }
      if (session.mode !== "subscription") throw new Error("This checkout is not a subscription.");
      if (session.status !== "complete") throw new Error("Checkout is not complete. Return to Settings to finish or manage your subscription.");
      const subscriptionId = typeof session.subscription === "string" ? session.subscription : session.subscription?.id;
      if (subscriptionId) {
        const subscription = await stripe.subscriptions.retrieve(subscriptionId);
        await syncIndustrySubscription(subscription, `checkout-reconcile:${session.id}`, undefined, user.id);
      }
    }
    const entitlement = await getUserEntitlement(user.id, "industry_pro");
    active = entitlement.active;
    trialEnds = entitlement.status === "trialing" ? entitlement.currentPeriodEnd : null;
  } catch (cause) {
    error = cause instanceof Error ? cause.message : "Could not verify checkout. Please retry.";
  }
  return <PurchaseConfirmation
    ready={active}
    plan="Industry Pro"
    title={active ? "Your Pro workspace is ready" : wrongAccount ? "Let’s find the right account" : "Checking your subscription"}
    description={active ? "Thanks for choosing Motiion. Your Pro tools are ready for your next project." : wrongAccount ? "Sign in with the account used at checkout to see your purchase." : error ? "We couldn’t verify your subscription yet. Check again or review billing before making another purchase." : "Your payment is still being confirmed. Checking again won’t charge you twice."}
    highlight={active ? "Industry Pro access is active" : undefined}
    detail={active ? "Create projects, bring your team together and manage casting and schedules in one place." : undefined}
    note={active ? trialEnds ? `Your trial runs until ${new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }).format(new Date(trialEnds))}. Manage your plan in billing.` : "Manage your subscription in billing settings." : undefined}
    href={active ? projectsCreateHref() : undefined}
    action="Start a project"
  >
    {!active && (wrongAccount ? <SignOutButton className="purchase-confirmation__primary" returnTo={`/payments/industry-success?session_id=${encodeURIComponent(sessionId ?? "")}`} label="Sign in with another account" /> : <CheckPurchaseAgain />)}
  </PurchaseConfirmation>;
}
