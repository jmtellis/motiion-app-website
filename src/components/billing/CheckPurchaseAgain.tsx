"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
export function CheckPurchaseAgain() {
  const router = useRouter();
  const [pending, start] = useTransition();
  return <button className="purchase-confirmation__primary" disabled={pending} aria-busy={pending} onClick={() => start(() => router.refresh())}>{pending ? "Checking your purchase…" : "Check again"}</button>;
}
