// Agreements & policies v2 — the starter agreements every property gets.
// Each one follows the usual shape of an Indian PG / hostel leave-and-licence
// agreement for its kind of stay: parties, accommodation, charges, deposit,
// notice, house rules, liability, termination and a declaration. Tenant
// details are {{variables}} filled in from the check-in. They are starting
// points, not legal advice: properties edit them to match their own terms.

const h = (text) => `<h2>${text}</h2>`;
const p = (text) => `<p>${text}</p>`;
const ol = (items) => `<ol>${items.map((item) => `<li>${item}</li>`).join("")}</ol>`;
const ul = (items) => `<ul>${items.map((item) => `<li>${item}</li>`).join("")}</ul>`;

const PARTIES = p(
  "This agreement is made on <b>{{agreement_date}}</b> at {{property_name}}, {{property_address}}, between <b>{{owner_name}}</b> (the Proprietor) and <b>{{tenant_name}}</b>, mobile {{tenant_mobile}}, permanent address {{tenant_address}} (the Tenant)."
);

const HOUSE_RULES = [
  "Keep the room, bathroom and common areas clean. Use only the bins provided for waste.",
  "Do not disturb other residents. Keep noise low between 10 pm and 6 am.",
  "Smoking, alcohol, drugs, gambling, weapons and any illegal activity are not allowed anywhere on the premises.",
  "Cooking appliances, heaters and extra electrical equipment need the Proprietor's written permission.",
  "Switch off lights, fans and air-conditioning when leaving the room.",
];

const DECLARATION = [
  h("Declaration"),
  p("The Tenant has read this agreement, understood it and signs it of their own free will. The details and ID proof ({{tenant_id_proof}}) given at check-in are true. This agreement is governed by the laws of India."),
];

const STANDARD_LONG_STAY = [
  PARTIES,
  h("1. Accommodation"),
  ol([
    "The Proprietor gives the Tenant Bed {{bed_number}} in Room {{room_number}} for residential use only, from <b>{{checkin_date}}</b> for a period of {{agreement_duration}}.",
    "This is a licence to stay, not a tenancy or lease. The Tenant may not sub-let, share or transfer the bed to anyone else.",
    "Furniture and fittings in the room are listed at check-in and must be returned in the same condition, allowing for normal wear.",
  ]),
  h("2. Rent and charges"),
  ol([
    "The Tenant pays a monthly rent of <b>{{monthly_rent}}</b> in advance, on or before the due date shown on the invoice.",
    "Late payment attracts the late fee set in the property's billing settings.",
    "Electricity and other usage-based charges are billed separately as per the property's settings, along with the rent.",
  ]),
  h("3. Security deposit"),
  ol([
    "The Tenant pays a refundable security deposit of <b>{{advance_amount}}</b>. No interest is paid on it.",
    "At check-out the deposit is refunded after deducting:" + ul(["Unpaid rent and charges", "Electricity dues", "Cost of repairing any damage beyond normal wear"]),
    "The refund is processed after the final settlement and handover of keys.",
  ]),
  h("4. Lock-in and notice"),
  ol([
    "There is a lock-in period of {{lock_in_period}}. Leaving earlier means paying rent for the rest of the lock-in.",
    "After the lock-in, either party may end the agreement by giving <b>{{notice_period}}</b> written notice. Rent for any shortfall in notice is deducted from the deposit.",
  ]),
  h("5. House rules"),
  ol([
    ...HOUSE_RULES,
    "Visitors are allowed only in the common area and only during visiting hours. No overnight guests without the Proprietor's approval.",
  ]),
  h("6. Maintenance and damage"),
  ol([
    "Report any repair needed to the property manager. Do not carry out repairs yourself.",
    "The Tenant pays for any damage they or their visitors cause to the room or common property.",
    "The Proprietor or their staff may inspect the room at a reasonable time with prior notice, or at once in an emergency.",
  ]),
  h("7. Liability"),
  p("The Tenant is responsible for their own belongings, cash and valuables. The Proprietor is not liable for any loss or theft."),
  h("8. Termination"),
  p("The Proprietor may end this agreement and ask the Tenant to vacate if rent is unpaid for more than 15 days, or if the Tenant breaks the house rules or the law. All dues must be cleared before vacating."),
  ...DECLARATION,
].join("");

const COLLEGE_STUDENT_LEASE = [
  PARTIES,
  p("The Tenant is a student of <b>{{institution_name}}</b>. Their parent or guardian, <b>{{guardian_name}}</b>, mobile {{guardian_mobile}}, joins this agreement as guarantor and signs it as witness."),
  h("1. Accommodation"),
  ol([
    "The Tenant gets Bed {{bed_number}} in Room {{room_number}} from <b>{{checkin_date}}</b> for {{agreement_duration}} (the academic period).",
    "The bed is for the Tenant's own use while studying. It may not be sub-let or shared.",
  ]),
  h("2. Fees and deposit"),
  ol([
    "Monthly rent is <b>{{monthly_rent}}</b>, payable in advance by the due date on the invoice. Late payment attracts the property's late fee.",
    "A refundable deposit of <b>{{advance_amount}}</b> is paid at check-in and refunded after the final settlement, less any dues or damage.",
    "The guardian is responsible for any rent or charges the Tenant does not pay.",
  ]),
  h("3. Timings and attendance"),
  ol([
    "Gates close at the time set by the property. Coming in late needs prior information to the warden.",
    "Staying out overnight or going home needs advance intimation to the warden and the guardian.",
    "The property may share the Tenant's in and out timings with the guardian.",
  ]),
  h("4. Conduct"),
  ol([
    ...HOUSE_RULES,
    "Ragging, harassment or bullying of any kind leads to immediate termination and is reported to the institution.",
    "Visitors, including friends from college, meet only in the visitors' area during visiting hours.",
  ]),
  h("5. Notice and vacating"),
  p("The Tenant gives {{notice_period}} notice before leaving, including at the end of the academic period. The room must be emptied and keys returned before the deposit is refunded."),
  h("6. Liability"),
  p("The Tenant keeps their own belongings safe. The Proprietor is not liable for loss of cash, gadgets or valuables. In a medical emergency the property will contact the guardian and may take the Tenant to the nearest hospital."),
  ...DECLARATION,
].join("");

const GUEST_HOUSE_POLICY = [
  p("This policy applies to <b>{{tenant_name}}</b>, mobile {{tenant_mobile}}, staying at {{property_name}}, {{property_address}}, from <b>{{checkin_date}}</b> to <b>{{checkout_date}}</b> in Room {{room_number}}."),
  h("1. Check-in and check-out"),
  ol([
    "Every guest must show a valid photo ID at check-in. ID given: {{tenant_id_proof}}.",
    "Check-in is from 12 noon and check-out is by 11 am. Late check-out depends on availability and may be charged.",
  ]),
  h("2. Tariff and payment"),
  ol([
    "The tariff is <b>{{daily_rent}}</b> per day, paid in full at check-in unless agreed otherwise.",
    "Extending the stay depends on availability and is charged at the same daily tariff.",
    "Leaving before {{checkout_date}} does not entitle the guest to a refund for the unused days.",
  ]),
  h("3. House rules"),
  ol([
    ...HOUSE_RULES,
    "Only registered guests may stay overnight.",
  ]),
  h("4. Damage and belongings"),
  p("Guests pay for any damage caused during their stay. The property is not responsible for valuables left in the room."),
  p("By signing, the guest accepts this policy."),
].join("");

const SHORT_TERM_RENTAL_POLICY = [
  PARTIES,
  h("1. Stay"),
  ol([
    "The Tenant stays in Bed {{bed_number}}, Room {{room_number}} from <b>{{checkin_date}}</b> to <b>{{checkout_date}}</b>.",
    "A valid photo ID ({{tenant_id_proof}}) is required at check-in.",
  ]),
  h("2. Charges"),
  ol([
    "The tariff is <b>{{daily_rent}}</b> per day. Weekly stays are billed for the full week in advance.",
    "A refundable deposit of <b>{{advance_amount}}</b> is collected at check-in and returned at check-out, less any dues or damage.",
    "Extensions depend on availability. Early check-out does not entitle the Tenant to a refund for unused days.",
  ]),
  h("3. House rules"),
  ol(HOUSE_RULES),
  h("4. Liability"),
  p("The Tenant pays for any damage they cause and keeps their own belongings safe. The Proprietor is not liable for loss or theft."),
  ...DECLARATION,
].join("");

const WORKING_PROFESSIONAL_AGREEMENT = [
  PARTIES,
  p("The Tenant is employed with <b>{{company_name}}</b> and has given their employer ID along with {{tenant_id_proof}} at check-in."),
  h("1. Accommodation"),
  ol([
    "The Tenant gets Bed {{bed_number}} in Room {{room_number}} from <b>{{checkin_date}}</b> for {{agreement_duration}}, for residential use only.",
    "The bed may not be sub-let or shared. Running a business from the room is not allowed.",
  ]),
  h("2. Rent and charges"),
  ol([
    "Monthly rent is <b>{{monthly_rent}}</b>, payable in advance by the due date on the invoice. Late payment attracts the property's late fee.",
    "If {{company_name}} pays the rent directly, the Tenant remains responsible for any amount it does not pay.",
    "Electricity and usage-based charges are billed separately as per the property's settings.",
  ]),
  h("3. Security deposit"),
  p("A refundable deposit of <b>{{advance_amount}}</b> is paid at check-in. It is refunded after the final settlement, less unpaid rent, electricity dues and damage."),
  h("4. Lock-in and notice"),
  ol([
    "There is a lock-in period of {{lock_in_period}}.",
    "After the lock-in, either party gives <b>{{notice_period}}</b> written notice to end the agreement. A job transfer does not waive the notice period.",
  ]),
  h("5. House rules"),
  ol([
    ...HOUSE_RULES,
    "Keep calls and meetings quiet so others working night shifts can rest.",
  ]),
  h("6. Termination"),
  p("The Proprietor may end this agreement if rent is unpaid for more than 15 days or if the Tenant breaks the house rules or the law."),
  ...DECLARATION,
].join("");

/** The starter agreements, in the order the list shows them. */
export const DEFAULT_AGREEMENTS = [
  {
    title: "Standard Long Stay Agreement",
    description: "Default agreement for monthly tenants.",
    appliesTo: "long",
    signatures: { tenant: true, owner: true, witness: true },
    body: STANDARD_LONG_STAY,
    activate: 2,
  },
  {
    title: "College Student Lease",
    description: "Adds guardian contact and curfew rules for students.",
    appliesTo: "long",
    signatures: { tenant: true, owner: true, witness: true },
    body: COLLEGE_STUDENT_LEASE,
    activate: 1,
  },
  {
    title: "Guest House Policy",
    description: "House rules for guests staying a few days.",
    appliesTo: "short",
    signatures: { tenant: true, owner: false, witness: false },
    body: GUEST_HOUSE_POLICY,
    activate: 1,
  },
  {
    title: "Short-Term Rental Policy",
    description: "Daily and weekly stays.",
    appliesTo: "short",
    signatures: { tenant: true, owner: true, witness: false },
    body: SHORT_TERM_RENTAL_POLICY,
    activate: 1,
    disabled: true,
  },
  {
    title: "Working Professional Agreement",
    description: "Draft for corporate tie-ups.",
    appliesTo: "long",
    signatures: { tenant: true, owner: true, witness: false },
    body: WORKING_PROFESSIONAL_AGREEMENT,
    activate: 0,
  },
];
