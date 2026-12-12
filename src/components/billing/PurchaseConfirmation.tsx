import Link from "next/link";
import { ArrowRight, Check, Users, ClipboardCheck, CalendarDays, CircleHelp } from "lucide-react";
import type { ReactNode } from "react";
import "./purchase-confirmation.css";

type Props = {
  ready?: boolean; plan?: string; title: string; description: string;
  highlight?: string; detail?: string; note?: string;
  href?: string; action?: string; children?: ReactNode;
};
export function PurchaseConfirmation({ ready, plan, title, description, highlight, detail, note, href, action, children }: Props) {
  return <main className={`purchase-confirmation${ready ? " purchase-confirmation--ready" : ""}`}>
    <section className="purchase-confirmation__content" aria-labelledby="purchase-title">
      <div className="purchase-confirmation__status">{ready ? <><Check size={16} aria-hidden /><h1 id="purchase-title">Purchase confirmed</h1></> : <><CircleHelp size={16} aria-hidden />Purchase status</>}</div>
      {!ready && <><h1 id="purchase-title">{title}</h1><p className="purchase-confirmation__intro" role="status">{description}</p></>}
      <div className={ready ? "purchase-confirmation__overview" : undefined}>
      {highlight && <div className="purchase-confirmation__receipt"><div className="purchase-confirmation__receipt-top"><span>{plan}</span><span className="purchase-confirmation__badge">{ready ? "Ready" : "Pending"}</span></div><h2>{highlight}</h2><p>{detail}</p>{note && <small>{note}</small>}</div>}
      {ready && <div className="purchase-confirmation__steps purchase-confirmation__steps--vertical" aria-label="What you can do next">
        <div><Users size={20} aria-hidden /><h3>Casting</h3><p>Find your cast and review submissions in one place.</p></div>
        <div><ClipboardCheck size={20} aria-hidden /><h3>Confirmations</h3><p>Send project details and keep track of who’s confirmed.</p></div>
        <div><CalendarDays size={20} aria-hidden /><h3>Scheduling + messages</h3><p>Keep your people in sync with schedules and project conversations.</p></div>
      </div>}
      </div>
      <div className="purchase-confirmation__actions">
        {href && <Link className="purchase-confirmation__primary" href={href}>{action}<ArrowRight size={18} aria-hidden /></Link>}
        {children}
      </div>
      {!ready && <footer><Link href="/dashboard/settings?section=billing">View billing</Link><span aria-hidden>·</span><Link href="/projects">Go to projects</Link></footer>}
    </section>
  </main>;
}
