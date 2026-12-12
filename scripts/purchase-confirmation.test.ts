import test from "node:test";
import assert from "node:assert/strict";
import { purchaseConfirmation } from "../src/lib/billing/purchase-confirmation";
import type { ProjectAccess, ProjectReceipt } from "../src/lib/billing/project-catalog";
const receipt: ProjectReceipt = { id: "pass", plan: "project_pass", provider: "stripe", status: "active", expires_at: null, activated_at: null, project_id: null };
const access: ProjectAccess = { monthly_limit: 0, active_projects: 0, legacy: false, purchases: [receipt] };
test("unused pass offers project creation and counts only available active passes", () => {
  const result = purchaseConfirmation(receipt, { ...access, purchases: [receipt, {...receipt, id:"revoked",status:"revoked"}, {...receipt,id:"used",project_id:"project"}] });
  assert.equal(result?.highlight, "1 Project Pass available");
  assert.equal(result?.href, "/projects?create=1");
});
test("activated pass returns to its existing project", () => {
  const result = purchaseConfirmation({...receipt, project_id:"project", activated_at:new Date().toISOString(), expires_at:"2099-01-01"}, access);
  assert.equal(result?.href, "/projects/project");
  assert.equal(result?.action, "Continue your project");
});
test("revoked, expired and inactive purchases never display ready", () => {
  for (const change of [{status:"revoked"}, {status:"inactive"}, {expires_at:"2020-01-01"}]) assert.equal(purchaseConfirmation({...receipt,...change}, access), null);
});
test("monthly plans show remaining capacity and avoid creation when full", () => {
  for (const plan of ["studio", "production_house"] as const) {
    const monthly = {...receipt,plan,expires_at:"2099-01-01"};
    assert.equal(purchaseConfirmation(monthly,{...access,monthly_limit:3,active_projects:1,purchases:[monthly]})?.highlight,"2 of 3 project slots available");
    assert.equal(purchaseConfirmation(monthly,{...access,monthly_limit:3,active_projects:3,purchases:[monthly]})?.href,"/projects");
    assert.equal(purchaseConfirmation(monthly,{...access,monthly_limit:3,active_projects:3,purchases:[monthly,receipt]})?.href,"/projects?create=1");
  }
});
