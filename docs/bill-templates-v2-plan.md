# Bill templates v2 — draft and architecture (for approval, no code yet)

Status: draft for review. Nothing in this plan is implemented. Source: the 8 Smartstay Ver-3 screens, the Figma Make "Subscription Module Design" preview, the current Bill Templates code, and the live billing API of the signed-in account.

## 1. What the designs ask for

| # | Figma node | Screen |
|---|---|---|
| 1 | 5140:207858 | Bill Templates list, Invoices tab: 3-column grid of A4 thumbnails (Rent, Booking, Advance, Manual, Retainer, Settlement), each with name and "Last updated … by Admin" |
| 2 | 5143:213049 | Same list, Receipts tab (Payment, Booking, Advance) |
| 3 | 5143:212630 | Card hover: thumbnail blurs, blue border, "Edit" button |
| 4 | 5149:125120 | Edit Template, Global Branding: contact fields, default signature (admin profile or upload), default bank account with preview, live preview with 75/90/100% zoom |
| 5 | 5151:126543 | Edit Template, Booking Invoice (draft): Save Draft, Publish, version history icon, per-section Global/Custom toggles, Notes, Terms & Conditions, Document Visibility (9 toggles) |
| 6 | 5154:129624 | Edit Template, Manual Invoice (published, locked): "Template Published", "Edit Template" button, same sections read-only |
| 7 | 5154:129534 | Version History drawer: v3 Current, v2, v1 with Restore, Duplicate, Delete |
| 8 | 5155:132067 | Edit Template, Advance Receipt: Header and Signature toggles, Acknowledgement, Notes, Visibility |

The Make preview adds the intent behind them: a Global Branding system that every template inherits, "Use Global Settings" per section, a Using Global / Customized / Draft / Published status, version history, role-based access, an unsaved-changes dialog (Discard / Save Draft / Continue Editing) and a publish confirmation.

## 2. What exists today

- `Settings/BillTemplates/` (route `bill-templates`, dev only in the nav) is a static mock: hard-coded sample data, `Receipt.jsx` is an empty stub, `InvoicePreview.jsx` renders a fixed 794px invoice.
- The real screen is `Settings/SettingInvoice.jsx` (3,270 lines, route `invoice`, nav item "Bill templates"). It is the only one that talks to the server.
- Real API, confirmed on the live account:
  - `GET /v2/hostel/config/:hostelId` returns the global part (`logo`, `signature`, `emailId`, `mobile`, and `isLogoCustomized`, `isMobileCustomized`, `isMailIdCustomized`, `isSignatureCustomized`) plus `templates[]`.
  - Each template has `typeId`, `type`, `prefix`, `suffix`, `gstPercentile`, `selectedBankId`, bank and UPI fields, `qrCodeUrl`, `invoiceNotes`, `receiptNotes`, `invoiceTermsAndCondition`, `receiptTermsAndCondition`, `invoiceTemplateColor`, `receiptTemplateColor`, invoice and receipt logo, signature, mobile and mail override fields.
  - `POST /v2/hostel/config/:hostelId` (multipart) saves it. Files: `hostelLogo`, `billSignature`, `invLogo`, `invSign`, `receiptLogo`, `receiptSign`, `qrCode`.
  - Both properties on the account return only two types, `ADVANCE` and `RENTAL`. An invoice and its receipt are the same record (for example RENTAL holds both `invoiceNotes` and `receiptNotes`).
- No API exists for draft/publish, versions, duplicate, document visibility toggles, footer text, website, GST number, a global default bank, or the admin profile signature.

## 3. Competitive research

| Product | What it does that matters here |
|---|---|
| Zoho Books | Templates are edited per document type from a templates list; each template has its own header, footer and terms. Zoho's help pages do not confirm a live preview in Books. |
| Stripe | Branding (logo, brand colour) is set once account-wide. Default memo, footer and custom fields can be overridden by a template, then by the single invoice; the more specific level wins. This is the "Use Global Settings" idea in the designs. |
| QuickBooks Online | Per form-type styles with Design, Content and Emails tabs; the preview updates as you change things; one template can be made the default. |
| PG apps (GoPGMS, Btroomer, TrackMyPG) | Receipts and number series exist; I found no evidence of logo, signature, bank or QR customisation. I could not find pages for Rentok, Zolo or Stanza. |

Takeaways: set branding once and show inheritance, edit per document type, preview live, and treat "which level wins" as something the screen must explain.

## 4. UX proposals on top of the designs

1. Make inheritance visible. Every section shows a "Global" chip when inherited and "Overrides global" plus a "Reset to global" link when customised. Global Branding shows "Used by N templates" and lists the ones that override something.
2. Link form and preview. Focusing a section scrolls the preview to it and outlines it briefly, so people see what a field changes.
3. One honest save model. A sticky bar shows "Unsaved changes" with Discard and Save. Switching templates or leaving asks first (the Make dialog). Browser close warns too.
4. Statuses with words, not just coloured dots. The nav dots in the design have no legend; use a small badge ("Using global", "Customised").
5. List cards are real buttons: Edit shows on hover and on keyboard focus. Thumbnails are the live preview component scaled down, not images.
6. Preview controls: 75 / 90 / 100 / Fit, a Pending / Paid sample toggle, sticky on desktop; on narrow screens the preview opens as a full-screen sheet.
7. States for every screen: loading skeleton, load error with Retry, no property, no permission, view-only (Edit hidden, preview kept). Permissions use `useHasPermission("Bills")`, the same module the current screen uses.
8. Parity with the current screen so nothing is lost: invoice number prefix and suffix, GST %, brand colour and the bank and QR upload exist in the real screen but not in the Figma designs. Proposal: one added card, "Numbering & tax", plus a colour swatch in the branding card.
9. Hostel name and address are not new fields; they come from Manage PG. Show them read-only with an "Edit in Manage PG" link instead of duplicating them.

## 5. API coverage: what is real, what is not

| Design element | Backend today | Plan |
|---|---|---|
| Logo, signature upload (global) | Yes | Real |
| Contact email and phone (global) | Yes | Real |
| Per-template header, signature, bank, QR overrides | Yes (invoice and receipt fields) | Real |
| Notes, Terms & Conditions per template | Yes, as strings | Real, plain multi-line text with a character counter. Rich text only if the PDF renderer supports it (ask backend) |
| Prefix, suffix, GST %, colour | Yes | Real (added card) |
| Rent and Advance invoice and receipt | Yes (types RENTAL, ADVANCE) | Real: 4 documents |
| Booking, Manual, Retainer, Settlement, Payment, Refund | No type exists | "Coming soon" card |
| Draft, Publish, Version history, Duplicate | No | "Coming soon" |
| Document Visibility toggles, footer text | No | "Coming soon" |
| Website, GST number, default global bank, admin-profile signature, role matrix | No | "Coming soon" (role access uses the existing permission) |

Risk to confirm with backend: the save endpoint takes a `templateTypeId` and the global flags in the same call, so a "Save Branding" with no template needs either any one type id or a global-only call.

## 6. Architecture

Same shape as Electricity and Billing rule v2, behind a new flag `VITE_BILL_TEMPLATES_V2` (added to `DesignSystem/flags.js` and `.env.example`). With the flag off, the old screens render unchanged. With it on, the `invoice` route (the nav's "Bill templates") renders the new list. The editor opens as a full-viewport layer from the same page (`?doc=rent-invoice`, `?doc=global`), so Back closes it and the shared settings shell stays untouched.

```
src/Pages/Settings/V2/BillTemplates/
  BillTemplatesV2.jsx        list page: header, Invoices/Receipts tabs, card grid, states, opens editor
  TemplateEditor.jsx         full-screen editor: top bar, left nav, form column, preview column, dirty guard
  editor/
    GlobalBrandingForm.jsx   contact, signature, brand colour, read-only hostel info
    TemplateForm.jsx         section cards for one document
    InheritSection.jsx       Global / Custom switch row + override body + "Reset to global"
    NumberingTaxCard.jsx     prefix, suffix, GST %
    BankQrField.jsx          bank select + preview card + QR upload
    FileField.jsx            logo / signature upload on DsDropzone
  preview/
    DocumentPreview.jsx      one invoice/receipt renderer, props = resolved document
    PreviewFrame.jsx         zoom 75/90/100/Fit and thumbnail scaling
  lib/
    billTemplates.js         pure: type map, normalise API, resolve global vs override, status, diff, validate, to-API payload
    billTemplatesService.js  the only place that calls the server (existing Action functions, same unwrap pattern as Billing rule v2)
```

Rules:
- Components come from `src/DesignSystem` (DsDrawer for version history later, DsDialog for the unsaved and discard dialogs, DsSwitch, DsFormField, DsDropzone, DsFileAttachment, DsBadge, DsTabs, DsSettingRow). Fields use `Utils/FieldStyles`. No new dependency.
- No Redux slice for this screen: load on open, hold the draft in component state, call `GET_TEMPLATE_LIST` after save so the old screens and other consumers see the change.
- The preview renders from a single resolved object: `resolve(global, templateOverrides)`, so toggling "Use global" is a pure function, and the list thumbnails, the live preview and the status badge all agree.
- The old `InvoicePreview.jsx` stays for the flag-off path; `DocumentPreview.jsx` replaces it for v2 (it supports receipts too).
- Dummy features sit behind a single `COMING_SOON` map in `billTemplates.js`; when the backend ships one, it flips to real in one place. They render with the existing coming-soon pattern, never as controls that look saved but are not.
- Shared edits are limited to `flags.js`, `.env.example` and the `invoice` route line in `Sidebar.jsx`.

## 7. Phases

1. Phase 1 (needs no backend): list with Invoices and Receipts, Global Branding, per-document overrides, notes and terms, numbering and tax, live preview with zoom, dirty guard, permissions and all states, for the four real documents.
2. Phase 2 (needs backend): the new document types, draft and publish, version history and duplicate, visibility toggles, footer text, website and GST number, default global bank, profile-signature sync.

## 8. Decisions needed from you

1. Features with no API (Draft/Publish, Version history, Duplicate, Visibility, extra document types): render them as "Coming soon" and disabled (recommended, same as Late fee), or hide them until the backend is ready?
2. Notes and Terms: plain text now (recommended), or keep the rich-text toolbar from the design? The toolbar would be display-only unless the PDF renderer handles formatting.
3. Add the "Numbering & tax" card (prefix, suffix, GST %, colour) so the new screen keeps what the old one does? Recommended yes.
4. Replace the old `invoice` route content when the flag is on (recommended), or only the dev-only `bill-templates` route?

## 9. Update after approval (what changed from the plan above)

- Decisions taken: all four recommended defaults were approved, with these changes.
- Because this is a brand-new feature, the backend is not a constraint: every screen in the designs is built, and the server side is one dummy service (`lib/billTemplatesService.js`, in memory per property, resets on a full reload) shaped like the API we would ask for. Draft, publish, versions, duplicate and visibility toggles all work in the UI. Nothing is disabled as "Coming soon".
- Editing one template never shows the other templates. The sidebar list in the designs is gone from the editor; the list page is the only place to switch templates, and Global Branding is its own card at the top of that page. This removes the "which template am I editing?" confusion and the switch-with-unsaved-changes case.
- Invoices have Notes and Terms & Conditions; receipts have Notes and Acknowledgement.
- The built screen is the "Bill templates new" route (`bill-templates`), behind `VITE_BILL_TEMPLATES_V2`. The old `invoice` route is untouched.
- The document layouts for the preview follow the "Billing New" page of the Figma file (node 7317:258797): Booking, Advance, Rent, Manual, Retainer and Final Settlement invoices; Payment, Booking, Advance, Refund and Settlement receipts.
