import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getStripeClient } from "@/lib/billing/stripe";
import { syncProjectCheckout } from "@/lib/billing/project-sync";
import { type ProjectAccess, type ProjectReceipt } from "@/lib/billing/project-catalog";
import { purchaseConfirmation } from "@/lib/billing/purchase-confirmation";
import { PurchaseConfirmation } from "@/components/billing/PurchaseConfirmation";
import { CheckPurchaseAgain } from "@/components/billing/CheckPurchaseAgain";
import { SignOutButton } from "@/components/talent-buyers/dashboard/SignOutButton";
export const dynamic = "force-dynamic";
export default async function Success({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  const params = await searchParams;
  const id = typeof params.session_id === "string" ? params.session_id : "";
  const returnTo = `/checkout/success?session_id=${encodeURIComponent(id)}`;
  const db = await createServerSupabaseClient();
  const user = db ? (await db.auth.getUser()).data.user : null;
  if (!user || !db) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  let confirmation: ReturnType<typeof purchaseConfirmation> = null;
  let wrongAccount = false;
  let title = "Confirming your purchase";
  let description = "Your purchase is still being confirmed. Check again in a moment. Checking again won’t charge you twice.";
  try {
    const stripe = getStripeClient();
    if (!stripe || !id.startsWith("cs_")) throw new Error("unavailable");
    const session = await stripe.checkout.sessions.retrieve(id);
    if (session.client_reference_id !== user.id) {
      wrongAccount = true;
      title = "Let’s find the right account";
      description = "Sign in with the account you used at checkout to see your purchase.";
    } else if (await syncProjectCheckout(session, stripe)) {
      const external = session.mode === "subscription" ? session.subscription : session.payment_intent;
      const externalId = typeof external === "string" ? external : external?.id;
      if (!externalId) throw new Error("missing receipt");
      const [receipt, access] = await Promise.all([
        db.from("project_purchases").select("id,plan,provider,status,expires_at,project_id,activated_at").eq("user_id", user.id).eq("provider", "stripe").eq("external_id", externalId).maybeSingle(),
        db.rpc("account_project_access"),
      ]);
      if (receipt.error || access.error || !receipt.data || !access.data) throw new Error("unavailable");
      confirmation = purchaseConfirmation(receipt.data as ProjectReceipt, access.data as ProjectAccess);
      if (!confirmation) {
        title = "This purchase is no longer active";
        description = "Check your billing details for the current status, or return to your projects.";
      }
    }
  } catch {
    title = "We couldn’t confirm your purchase yet";
    description = "Your purchase status is temporarily unavailable. Please check again or review billing before making another purchase.";
  }
  return confirmation ? <PurchaseConfirmation ready {...confirmation} /> : <PurchaseConfirmation title={title} description={description}>
    {wrongAccount ? <SignOutButton className="purchase-confirmation__primary" returnTo={returnTo} label="Sign in with another account" /> : <CheckPurchaseAgain />}
  </PurchaseConfirmation>;
}
