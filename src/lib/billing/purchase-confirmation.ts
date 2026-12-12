import { PROJECT_CATALOG, receiptIsActive, type ProjectAccess, type ProjectReceipt } from "./project-catalog";
import { projectsCreateHref } from "../talent-buyers/projects-hub-constants";

export function purchaseConfirmation(receipt: ProjectReceipt, access: ProjectAccess) {
  if (!receiptIsActive(receipt)) return null;
  const pass = receipt.plan === "project_pass";
  const assigned = pass && !!receipt.project_id;
  const available = access.purchases.filter(p => p.plan === "project_pass" && !p.project_id && receiptIsActive(p)).length;
  const slots = Math.max(0, access.monthly_limit - access.active_projects);
  return {
    plan: PROJECT_CATALOG[receipt.plan].name,
    title: assigned ? "Your project is in motion" : pass ? "Your next project starts here" : `Your ${PROJECT_CATALOG[receipt.plan].name} plan is ready`,
    description: assigned ? "Your Project Pass is already active on a project. Pick up where you left off." : "Thanks for choosing Motiion. Bring your next idea to life, with your people and plans in one place.",
    highlight: pass ? assigned ? "Project Pass activated" : `${available} Project ${available === 1 ? "Pass" : "Passes"} available` : `${slots} of ${access.monthly_limit} project slots available`,
    detail: pass ? assigned ? "Return to your project to manage your team, casting and schedule." : "Your 90 days begin when the pass activates on a project. If you have monthly capacity, that is used first." : `${access.active_projects} active projects using monthly capacity. Manage your subscription anytime in billing.`,
    note: pass ? "One-time purchase · No automatic renewal" : "Monthly subscription · Renews until canceled",
    href: assigned ? `/projects/${receipt.project_id}` : pass || slots > 0 || available > 0 || access.legacy ? projectsCreateHref() : "/projects",
    action: assigned ? "Continue your project" : pass || slots > 0 || available > 0 || access.legacy ? "Start a project" : "Go to projects",
  };
}
