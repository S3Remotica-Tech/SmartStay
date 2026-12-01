# Subscription & Billing (Settings v2) — plan

Reference for finishing the Subscription & Billing feature: what the frontend
already does, what the backend must provide, the payment set-up, and the work
left before it can go live.

- Figma: *Smartstay Ver-3* → "Billing cards" `5221:143609`, "Upgrade" `5213:138607`.
- Code: `src/Pages/Settings/V2/Subscription/`.
- Flag: `VITE_SUBSCRIPTION_V2=true` (`src/DesignSystem/flags.js`). If the flag is not set, the old
  `SubscriptionFile/SettingSubscription` and `AllPlans` screens render.
- Settings nav: **Billing & plans** has two sub-pages. **Billing** is `/settings/:hostelId/subscription`. **Plans** is
  `/settings/:hostelId/allplans`. Both render `SubscriptionV2` (`page="billing" | "plans"`). Upgrade buttons navigate to
  Plans, and a finished checkout navigates back to Billing.

---

## 1. What is built (frontend)

| Area | File | Notes |
|---|---|---|
| Page, banner, dialogs | `SubscriptionV2.jsx` | Billing and Plans pages (one component, `page` prop). Has loading, error, no-property and no-permission states. In development builds only, a **Preview state** switch shows every Figma state. |
| Status card | `StatusCard.jsx` | Free trial, trial ending soon (amber), active plan, renewing soon, subscription expired and trial expired (read-only "Limited Access Mode" list). |
| Payment methods | `BillingSections.jsx` | Empty state with the accepted payment types. Add method (UPI AutoPay / card / e-NACH). Make default. Remove (with confirmation). |
| Invoice information | `InvoiceInfoSection.jsx` | Email-invoices switch. Billing address drawer (legal name, GSTIN, address, PIN, billing email; validated). Invoice memo dialog: title, one textarea, text Cancel, Save disabled until changed (max 250 characters; counter in the last 50). |
| Past invoices | `BillingSections.jsx` | Table (number, date, plan, amount, status, PDF), or an empty state. |
| Plans | `PlansPanel.jsx` | Monthly / Yearly switch (sliding pill, "Save 20%"). Three plan cards; the button text depends on the state (current / upgrade / downgrade / switch cycle / renew / contact sales). "…and N more" expands. Premium uses the solid sparkles icon. |
| Compare all features | `ComparePlans.jsx` | Opens under the cards and scrolls to its top. The plan header row (name, price, action) is sticky. Each section title (Essentials, Billing & payments, Notifications, …) is sticky under it while its rows are on screen, then the next section takes its place. Below `md` the table scrolls sideways instead. The current plan column is tinted. |
| Property switcher | `../HostelSwitcher.jsx` | Settings top bar chip with the current property (ClickUp-style). The panel shows its plan + Upgrade, Manage PG / Billing links, the property list (search from 7), and Add property. Switching writes the same cookie, localStorage and redux as the main sidebar, then reopens the same settings page under the new id. |
| Checkout, sales, usage, auto-renew | `SubscriptionDialogs.jsx` | Order summary with 18% GST, "Secured by Razorpay", contact-sales request, usage bars, auto-renew on/off. |
| Rules & formatters | `lib/subscription.js` | Plan catalogue (placeholder), `subscriptionView()` state rules, pricing, GST, address validation. |
| **API layer (dummy)** | `lib/subscriptionService.js` | The only file that talks to the server. It is in-memory today. Replace each function body; the screens do not change. |
| Motion | `subscription.css` | Cards rise in (staggered), a soft shine runs once on the active plan and on hover, progress bars grow, plan cards lift a little on hover. Everything is off under `prefers-reduced-motion`. |

The comparison matrix (`PLAN_COMPARISON` in `lib/subscription.js`) is a **placeholder**. What each plan
includes is set per customer by the backend or the SmartStay sales console. The backend team decides
the final rows and values and sends them with the plans (see `GET /v2/billing/plans` below). Each
value is `true` (solid tick), `false` (dash) or a string (shown as text).

### State rules (`subscriptionView`)

| kind | When | UI |
|---|---|---|
| `trial` | `isTrial` and more than 5 days left | Blue trial card, progress, Upgrade Now |
| `trial-ending` | `isTrial` and 5 days or fewer left | Amber "Ending Soon" pill, amber bar, top banner |
| `trial-expired` | `isTrial` and end date has passed | Illustration, Limited Access list, Choose Plan |
| `active` | Paid and more than 7 days to renewal | Plan card with details row |
| `renewing` | Paid and 7 days or fewer left | Amber "Renews in N days". The banner shows only if auto-renew is off |
| `expired` | Paid and end date has passed, or `status = expired` | Renew Subscription, "Continue with previous plan ₹599 →" |

The thresholds are constants in `lib/subscription.js`. Ideally the backend sends `status` and
`daysLeft` directly, so the web app, mobile app and sales console all agree.

---

## 2. Payment gateway — recommendation

**Razorpay Subscriptions** (primary). Alternatives: Cashfree Subscriptions, PayU.

Why Razorpay:
- It supports **UPI AutoPay**, card e-mandates and **e-NACH** under one Subscriptions API. These are
  the three options in the "Add a payment method" dialog.
- The hosted checkout keeps card data and UPI PINs away from SmartStay. This keeps the PCI-DSS scope
  at SAQ-A: **never collect card numbers in our UI.**
- It handles the RBI recurring-payment rules for us (see below).
- It has Plans, Subscriptions, Invoices, webhooks and a test mode. It is already common for Indian SaaS products.

Stripe India is limited for recurring INR payments to Indian customers. Use it only if SmartStay sells abroad.

### RBI e-mandate rules the product must follow
- Recurring debits up to **₹15,000** go through without extra approval. Above that, each debit
  needs approval (AFA). Yearly Enterprise plans can go over this limit, so use e-NACH or a
  payment link for them.
- A **pre-debit notification at least 24 hours before** each charge is mandatory. Razorpay sends
  it. We should also send an in-app / email reminder about 3 days before.
- The customer can cancel the mandate at any time, from their bank/UPI app or from our
  "Remove payment method" button. Handle the `subscription.cancelled` / `token.cancelled` webhooks.

### Flow
```
Plans → Select plan → CheckoutDialog (summary + GST)
  → POST /v2/subscription/checkout  → { gatewaySubscriptionId, keyId, amount, prefill }
  → open Razorpay Checkout (subscription_id) in the browser
  → success callback → POST /v2/subscription/verify (signature check on the server)
  → webhook subscription.activated / subscription.charged → server marks the subscription paid,
    creates the GST invoice, emails it
  → frontend re-loads the billing summary (poll for ~10 s if the webhook is late)
```
Never trust the browser callback alone. The **webhook is the source of truth.**

---

## 3. API contract (proposal for the backend)

All endpoints are on V2 (`AxiosConfigV2`), scoped to `hostelId` (or to the owner account if billing
is per account; see open questions). Money is in **paise as integers** on the wire and is converted
in the service file. Dates are ISO `YYYY-MM-DD` (or ISO timestamps).

Existing endpoints (usable today, response shapes still to be confirmed):
- `GET /v2/plans` — plan list.
- `GET /v2/plans/:hostelId` — current plan.
- `POST /v2/subscription/subscribe/:hostelId` — returns a payment `url` (the old flow opens it in a new tab).
- `GET /v2/subscription/download/:hostelId/:subscriptionId` — invoice PDF.

Needed:

| Method & path | Purpose | Response (sketch) |
|---|---|---|
| `GET /v2/billing/:hostelId/summary` | Everything on the Billing tab in one call | `{ subscription, usage, paymentMethods[], invoiceEmails, billingAddress, memo }` |
| `GET /v2/billing/:hostelId/invoices?page=` | Past invoices (paginated) | `{ items:[{ id, number, date, description, amount, status }], total }` |
| `GET /v2/billing/:hostelId/invoices/:id/pdf` | GST invoice PDF | blob |
| `GET /v2/billing/plans?cycle=` | Plans for **this customer** (sales-console overrides applied) | `{ plans:[{ id, name, rank, tagline, badge, monthly, yearlyPerMonth, features[], moreFeatures[], limits, custom }], comparison:[{ key, title, rows:[{ label, values:{ <planId>: true \| false \| string } }] }] }` |
| `POST /v2/billing/:hostelId/checkout` | Start a purchase / upgrade / renewal | `{ gatewaySubscriptionId, keyId, amount, gst, credit, total }` |
| `POST /v2/billing/:hostelId/checkout/verify` | Verify the gateway signature | `{ status }` |
| `POST /v2/billing/:hostelId/change-plan` | Downgrade or switch cycle at the next renewal | `{ effectiveDate }` |
| `PATCH /v2/billing/:hostelId/auto-renew` | `{ enabled }` | `{ autoRenew }` |
| `POST /v2/billing/:hostelId/payment-methods` | Start a mandate set-up | `{ gatewaySubscriptionId \| authLink }` |
| `PATCH /v2/billing/:hostelId/payment-methods/:id/default` | Make default | `paymentMethods[]` |
| `DELETE /v2/billing/:hostelId/payment-methods/:id` | Cancel the mandate | `paymentMethods[]` |
| `PUT /v2/billing/:hostelId/address` | Billing address + GSTIN | `billingAddress` |
| `PUT /v2/billing/:hostelId/invoice-settings` | `{ invoiceEmails, memo }` | same |
| `POST /v2/billing/:hostelId/sales-request` | Enterprise / custom lead for the sales console | `{ ok }` |
| `POST /v2/billing/webhooks/razorpay` | Gateway webhooks (server only, signature-checked) | — |

`subscription` object:
```json
{
  "planId": "premium", "planName": "Premium", "isTrial": false,
  "status": "trial | active | past_due | expired | cancelled",
  "cycle": "monthly | yearly", "startDate": "2026-11-25", "endDate": "2026-12-25",
  "daysLeft": 24, "autoRenew": true, "paymentStatus": "paid | failed | pending",
  "mandate": { "type": "upi | card | emandate", "label": "UPI Auto Debit" },
  "previousPlanId": "basic"
}
```
`usage`: `{ properties, staff, tenants }`, with limits taken from the plan.

To wire it: implement each function in `lib/subscriptionService.js`, either through a saga (the
house pattern: `X_SAGA` → API in `Redux/Action/SettingsAction.js` → reducer) or through direct
async calls like the other v2 service files. Map paise to rupees and server field names in that
file only.

---

## 4. Backend / business work needed

1. **Billing entity.** Decide whether billing is per owner account or per hostel. The UI is
   hostel-scoped today; most SaaS bills the account. This changes every URL above.
2. **Plan catalogue + per-customer overrides** (sales console): price, limits, feature flags,
   custom Enterprise quotes, coupons and discounts, trial length.
3. **Entitlements service.** One endpoint (`GET /v2/entitlements`) that the whole app reads, so
   locked features (the "Limited Access Mode" list) are enforced **on the server**. The frontend only hides UI.
   Hook it into `useHasPermission` / `hotelDetailsinPg.isSubscriptionActive`, which already exist.
4. **Read-only mode** after expiry: block writes with HTTP 402/403 + code `SUBSCRIPTION_EXPIRED`. Add a
   global saga handler (next to `ACCESS_RESTRICTION_ERROR`) that shows a "Renew to continue" dialog.
5. **Proration.** Upgrade = charge now, with a credit for the unused days of the old plan.
   Downgrade / cycle change = takes effect at the next renewal. The server calculates the money
   and returns `credit` and `total` for the checkout summary. The frontend never computes the final amount.
6. **GST invoicing.** Sequential invoice numbers per financial year (`SS/26-27/00001`), SmartStay
   GSTIN, customer GSTIN (B2B) or state (B2C), CGST+SGST vs IGST by place of supply, SAC code (confirm
   with the CA), HSN summary, PDF + email. Credit notes for refunds.
7. **Dunning.** On a failed charge, retry on days 1, 3 and 5. Move through `past_due`, then a
   3–7 day grace period, then `expired`. Send email / WhatsApp / in-app at each step. The banner
   and `paymentStatus: failed` are already in the UI.
8. **Notifications.** Trial ending (7/3/1 days), renewal reminder (3 days, as well as the RBI 24 h
   notice), payment success / failure, card or mandate expiring.
9. **Webhooks**: `subscription.activated|charged|pending|halted|cancelled|completed`,
   `payment.failed`, `invoice.paid`, `token.cancelled`. Make them idempotent (store the event id)
   and check the signature.
10. **Audit log** of plan changes, payment-method changes and address edits (who and when).

---

## 5. Frontend work left

- [ ] Replace the `lib/subscriptionService.js` dummies with real calls. Delete `PREVIEW_SCENARIOS`
      and the Preview-state switch, or keep them behind development mode only (as now).
- [ ] Load the Razorpay Checkout script only on the checkout step. This is a new external script:
      agree on it with the team first. Open it with `subscription_id`, handle dismiss / failure, and poll the summary.
- [ ] Settings nav plan card (`DsPlanCard` in `SettingsShellV2`) and the plan line in `HostelSwitcher` still use
      `PLAN_MOCK`. Feed both from the same summary (per property if billing is per hostel).
- [ ] App-wide expiry banner / read-only guard (outside Settings), from the entitlements endpoint.
- [ ] Server-side pagination for invoices (`ApiPagination`) once there are more than ~12.
- [ ] Permissions: only the owner (or the `Subscription` write permission) can pay or change plans.
      Others see read-only. The page already checks `canReadModule("Subscription")`.
- [ ] Reducer / service tests for `subscriptionView`, `priceFor`, `checkoutSummary`, `validateAddress`.
- [ ] Remove the old `SubscriptionFile/*` screens once the flag is on everywhere.

---

## 6. UX decisions (keep these)

- One clear primary action per state: Upgrade Now (trial), Renew Subscription (expired), Choose
  Plan (trial expired), Change Plan (active).
- Always show prices **plus GST** and the total before payment. No surprise charges.
- Downgrades never take effect immediately. Say so on the plans page.
- Cancelling auto-renew always says the exact date the plan stays active until.
- Never ask for card or UPI details in SmartStay's own UI. Always use the gateway's page.
- Motion is subtle (≤ 400 ms, ≤ 8 px) and respects reduced-motion.

## 7. Open questions

1. Per-account or per-hostel billing?
2. Final plan names and prices (Figma says Starter / Basic / Premium / Professional / Enterprise; the
   UI uses Basic / Premium / Enterprise).
3. Yearly discount (Figma says 20%), and whether yearly plans can be refunded.
4. Is Premium still "Beta" at launch?
5. Who can pay: owner only, or any staff role with the Subscription write permission?
6. Payment methods per account: one default plus a backup, or one only?
