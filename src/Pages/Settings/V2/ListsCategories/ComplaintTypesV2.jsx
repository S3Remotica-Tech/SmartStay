import React from "react";
import { ChatBubbleLeftEllipsisIcon } from "@heroicons/react/24/outline";
import withErrorBoundary from "../../../../Hoc/WithErrorBountry";
import NamedListV2 from "./NamedListV2";
import {
  addComplaintType,
  deleteComplaintType,
  getComplaintTypes,
  renameComplaintType,
  sanitizeComplaintType,
} from "./lib/complaintTypeService";

const CONFIG = {
  title: "Complaint types",
  description: "What tenants can raise a complaint about. They pick one of these when reporting a problem.",
  module: "Complaints",
  noun: { one: "complaint type", many: "complaint types", One: "Complaint type" },
  icon: ChatBubbleLeftEllipsisIcon,
  emptyMessage:
    "Tenants choose a type when they report a problem, so your team knows who should fix it. Start with a common one or add your own.",
  deleteMessage:
    "Tenants can no longer choose it for new complaints. A type that existing complaints still use can't be deleted.",
  placeholder: "e.g. Water supply",
  helper: "Letters and spaces only",
  sanitize: sanitizeComplaintType,
  starters: [
    "Water supply",
    "Electricity",
    "Wifi",
    "Room cleaning",
    "Food",
    "Plumbing",
    "Furniture",
    "Noise",
  ],
  load: getComplaintTypes,
  add: addComplaintType,
  rename: renameComplaintType,
  remove: deleteComplaintType,
};

/** Settings → Lists & categories → Complaint types on Design System v2, behind VITE_COMPLAINT_TYPES_V2. */
function ComplaintTypesV2() {
  return <NamedListV2 config={CONFIG} />;
}

export default withErrorBoundary(ComplaintTypesV2);
