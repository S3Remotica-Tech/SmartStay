import React, { useRef, useState } from "react";
import PropTypes from "prop-types";
import { useSelector } from "react-redux";
import { ArrowLeft2, DocumentText, DocumentUpload } from "iconsax-react";
import { BTN_PRIMARY, BTN_TERTIARY, BTN_SM } from "../../Utils/ButtonStyles";
import { createPdfFromPages, downloadPdf } from "../../Utils/ExportPdf";

const RULES = [
  {
    title: "Rules & Regulations",
    items: [
      "The tenant shall maintain cleanliness and hygiene within the premises.",
      "The tenant shall not cause disturbance to other occupants.",
      "Smoking, alcohol consumption, illegal activities, or prohibited substances are strictly not allowed inside the property.",
      "Guests are permitted only as per property guest policy.",
      "Any damage caused to property assets shall be recovered from the tenant.",
      "The tenant must comply with all property rules communicated by management.",
    ],
  },
  {
    title: "Electricity & Utility Charges",
    items: [
      "Electricity charges shall be calculated based on property billing rules.",
      "Additional utility charges, if applicable, will be included in monthly invoices.",
      "Any outstanding dues must be cleared before checkout.",
    ],
  },
  {
    title: "Rent Payment Terms",
    items: [
      "Rent must be paid on or before the due date.",
      "Late payment penalties may apply according to the property's billing settings.",
      "Outstanding dues may affect future accommodation approvals.",
    ],
  },
  {
    title: "Room / Bed Change Policy",
    items: [
      "The management reserves the right to relocate tenants when necessary.",
      "Any rent difference resulting from room or bed changes will be adjusted in future invoices or wallet balances.",
    ],
  },
  {
    title: "Security Deposit",
    items: [
      "Security deposit shall be refundable subject to deduction of:",
      "Deposit refunds will be processed after final settlement.",
    ],
    bullets: [
      "Outstanding rent",
      "Electricity charges",
      "Property damages",
      "Other approved charges",
    ],
  },
  {
    title: "Termination & Checkout",
    items: [
      "The tenant shall provide notice as per the property's notice period policy.",
      "Final settlement will be generated at the time of checkout.",
      "All dues must be cleared before vacating the premises.",
    ],
  },
];

function SectionBar({ children }) {
  return (
    <p className="mb-[8px] flex h-[28px] items-center bg-[#EEEFF1] pl-[10px] font-gilroy text-[10px] font-semibold uppercase text-[#222222] border-l-[3px] border-solid !border-l-[#9CA3AF]">
      {children}
    </p>
  );
}

SectionBar.propTypes = { children: PropTypes.node };

function Row({ label, value, labelWidth = 72 }) {
  return (
    <div className="flex items-start border-b-[1px] border-solid border-[#E5E7EB] py-[4px] font-gilroy text-[9px]">
      <span className="shrink-0 font-semibold text-[#222222]" style={{ width: labelWidth }}>
        {label}
      </span>
      <span className="mr-[6px] shrink-0">:</span>
      <span className="min-w-0 break-words text-[#222222]">{value || "-"}</span>
    </div>
  );
}

Row.propTypes = {
  label: PropTypes.string.isRequired,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  labelWidth: PropTypes.number,
};

function SignatureBlock() {
  return (
    <div className="mt-[16px] grid grid-cols-2 gap-[24px] font-gilroy text-[9px]">
      <div>
        <div className="h-[28px]" />
        <p className="font-semibold text-[#222222]">Tenant Signature</p>
        <p className="mt-[8px] text-[#222222]">Date:</p>
      </div>
      <div>
        <div className="h-[28px]" />
        <p className="font-semibold text-[#222222]">Property Manager Signature</p>
        <p className="mt-[8px] text-[#222222]">Date:</p>
      </div>
    </div>
  );
}

function PageFooter({ generatedOn, documentId }) {
  return (
    <div className="mt-[12px] flex items-end justify-between border-t-[1px] border-solid border-[#E5E7EB] pt-[8px] font-gilroy text-[7px] text-[#6B7280]">
      <span>
        This is a system-generated document from
        <br />
        SmartStay PG/Hostel Management System
      </span>
      <span className="text-right">
        Generated on: <b>{generatedOn}</b>
        <br />
        Document ID: {documentId}
      </span>
    </div>
  );
}

PageFooter.propTypes = {
  generatedOn: PropTypes.string,
  documentId: PropTypes.string,
};

const formatRupee = (amount) =>
  amount === undefined || amount === null || amount === ""
    ? ""
    : `₹${Number(amount).toLocaleString("en-IN")}`;

// Reads the tenant from the store and shapes it for the agreement screens.
export function useAgreementTenantInfo() {
  const customer = useSelector((state) => state.UsersList?.customerdetails);
  const hostelInfo = customer?.hostelInfo;
  const photo = customer?.profilePic || customer?.kycInfo?.aadhaarImage || null;

  return {
    customerId: customer?.customerId,
    name: [customer?.firstName, customer?.lastName].filter(Boolean).join(" "),
    initials: customer?.initials,
    photo,
    mobile: customer?.mobileNo ? `+${customer?.countryCode || ""} ${customer.mobileNo}` : "",
    email: customer?.emailId,
    property: hostelInfo?.hostelName || customer?.hostelName || "",
    roomBed: [hostelInfo?.floorName, hostelInfo?.roomName, hostelInfo?.bedName]
      .filter(Boolean)
      .join(", "),
    checkInDate: hostelInfo?.joiningDate ? hostelInfo?.joiningDate : "",

    monthlyRent: formatRupee(hostelInfo?.monthlyRent),
    advance: formatRupee(customer?.advanceInfo?.advanceAmount),
    amenities: "",
    status: customer?.customerCurrentStatus?.replaceAll("_", " "),
    assignedBy: customer?.createdByName,
    address: {
      house: customer?.houseNo,
      street: customer?.street,
      landmark: customer?.landmark,
      cityState: [customer?.city, customer?.state].filter(Boolean).join(", "),
      pincode: customer?.pincode,
    },
    idProof: {
      aadhaar: customer?.kycInfo?.aadhaarNo ? "Verified" : "",
      pan: customer?.kycInfo?.panNo ? "Verified" : "",
    },
  };
}

function AgreementTenantReport({ show, onBack, templateTitle }) {
  const report = useAgreementTenantInfo();
  const pageOneRef = useRef(null);
  const pageTwoRef = useRef(null);
  const [exporting, setExporting] = useState(false);

  if (!show) return null;

  const generatedOn = new Date().toLocaleString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  const documentId = `TEN-${new Date().getFullYear()}-${String(report?.customerId || "0").padStart(4, "0")}`;

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const { pdf } = await createPdfFromPages(
        [pageOneRef.current, pageTwoRef.current].filter(Boolean),
        { orientation: "portrait" }
      );
      downloadPdf(pdf, `${(report?.name || "tenant").replace(/\s+/g, "-")}-agreement.pdf`);
    } finally {
      setExporting(false);
    }
  };

  const pageClass =
    "mx-auto aspect-[210/297] w-full shrink-0 overflow-hidden rounded-[16px] border-[1px] border-solid border-[#E5E7EB] bg-white p-[20px] shadow-sm";

  return (
    <>
      <div
        data-testid="agreement-report-backdrop"
        className="fixed inset-0 z-[1120] bg-black/40"
        onClick={onBack}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="fixed right-0 top-0 z-[1130] flex h-full w-[640px] max-w-full flex-col bg-white font-gilroy shadow-xl"
      >
        <div className="flex items-center justify-between gap-[12px] px-[16px] py-[16px]">
          <div className="flex min-w-0 items-center gap-[12px]">
            <button
              type="button"
              data-testid="agreement-report-back-btn"
              onClick={onBack}
              aria-label="Back"
              className="flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-full border-[1px] border-solid border-[#E5E7EB]"
            >
              <ArrowLeft2 size={16} color="#222222" />
            </button>
            <h2 className="truncate font-gilroy text-[20px] font-semibold text-[#222222]">
              Preview Agreement
            </h2>
          </div>
          <div className="flex shrink-0 items-center gap-[8px]">
            <button
              type="button"
              data-testid="agreement-report-disclose-btn"
              className={`${BTN_TERTIARY} ${BTN_SM}`}
            >
              <DocumentText size={16} color="#222222" />
              Disclose
            </button>
            <button
              type="button"
              data-testid="agreement-report-export-pdf-btn"
              disabled={exporting}
              onClick={handleExport}
              className={`${BTN_PRIMARY} ${BTN_SM}`}
            >
              <DocumentUpload size={16} color="#FFFFFF" />
              {exporting ? "Exporting..." : "Export as PDF"}
            </button>
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-[16px] overflow-y-auto bg-[#F5F7FB] px-[16px] pb-[24px] pt-[16px]">
          {templateTitle && (
            <p className="font-gilroy text-[12px] font-medium text-[#6B7280]">
              Template: {templateTitle}
            </p>
          )}

          {/* Page 1 – tenant profile */}
          <div ref={pageOneRef} className={pageClass}>
            <div className="text-center">
              <h1 className="font-gilroy text-[14px] font-semibold tracking-[0.6px] text-[#222222]">
                TENANT PROFILE REPORT
              </h1>
              <p className="font-gilroy text-[9px] text-[#222222]">
                For Agreement &amp; Verification Purposes
              </p>
            </div>

            <div className="mt-[12px] flex items-center gap-[16px]">
              <div className="flex shrink-0 flex-col items-center">
                {report?.photo ? (
                  <img
                    src={report.photo}
                    alt="Passport"
                    crossOrigin="anonymous"
                    className="h-[72px] w-[72px] rounded-[8px] object-cover"
                  />
                ) : (
                  <div className="flex h-[72px] w-[72px] items-center justify-center rounded-[8px] bg-[#E5E7EB] font-gilroy text-[18px] font-semibold text-[#4B5563]">
                    {report?.initials || "NA"}
                  </div>
                )}
                <span className="mt-[4px] font-gilroy text-[7px] text-[#222222]">Passport Photo</span>
              </div>
              <div className="min-w-0 flex-1">
                <Row label="Full Name" value={report?.name?.toUpperCase()} labelWidth={80} />
                <Row label="Mobile Number" value={report?.mobile} labelWidth={80} />
                <Row label="Email Address" value={report?.email} labelWidth={80} />
              </div>
            </div>

            <div className="mt-[14px]">
              <SectionBar>Accommodation Details</SectionBar>
              <div className="grid grid-cols-2 gap-x-[16px]">
                <Row label="Property Name" value={report?.property} labelWidth={76} />
                <Row label="Room Number" value={report?.roomBed} labelWidth={76} />
                <Row label="Joining Date" value={report?.checkInDate} labelWidth={76} />
                <Row label="Monthly Rent & Advance" value={`${report?.monthlyRent || "-"} , ${report?.advance || "-"}`} labelWidth={76} />
                <Row label="Tenant Status" value={report?.status} labelWidth={76} />
                <Row label="Assigned by" value={report?.assignedBy} labelWidth={76} />
              </div>
            </div>

            <div className="mt-[12px]">
              <SectionBar>Permanent Address</SectionBar>
              <div className="grid grid-cols-2 gap-x-[16px]">
                <Row label="House/Apartment" value={report?.address?.house} labelWidth={76} />
                <Row label="Street/Area" value={report?.address?.street} labelWidth={76} />
                <Row label="Landmark" value={report?.address?.landmark} labelWidth={76} />
                <Row label="City & State" value={report?.address?.cityState} labelWidth={76} />
                <Row label="Pincode" value={report?.address?.pincode} labelWidth={76} />
              </div>
            </div>

            <div className="mt-[12px] grid grid-cols-2 gap-x-[16px]">
              <div>
                <SectionBar>Guardian Details</SectionBar>
                <Row label="Name" value={report?.guardian?.name} labelWidth={60} />
                <Row label="Relationship" value={report?.guardian?.relationship} labelWidth={60} />
                <Row label="Occupation" value={report?.guardian?.occupation} labelWidth={60} />
                <Row label="Contact" value={report?.guardian?.contact} labelWidth={60} />
              </div>
              <div>
                <SectionBar>Employment Details</SectionBar>
                <Row label="Company" value={report?.job?.company} labelWidth={60} />
                <Row label="Designation" value={report?.job?.designation} labelWidth={60} />
                <Row label="Shift Type" value={report?.job?.shift} labelWidth={60} />
                <Row label="Work Location" value={report?.job?.location} labelWidth={60} />
              </div>
            </div>

            <div className="mt-[12px] grid grid-cols-2 gap-x-[16px]">
              <div>
                <SectionBar>Vehicle Information</SectionBar>
                <Row label="Vehicle Type" value={report?.vehicle?.type} labelWidth={60} />
                <Row label="Vehicle Number" value={report?.vehicle?.number} labelWidth={60} />
              </div>
              <div>
                <SectionBar>ID Proof Details</SectionBar>
                <Row label="Aadhar Card" value={report?.idProof?.aadhaar} labelWidth={60} />
                <Row label="Pan Card" value={report?.idProof?.pan} labelWidth={60} />
              </div>
            </div>

            <div className="mt-[12px]">
              <SectionBar>Declaration</SectionBar>
              <p className="border-b-[1px] border-solid border-[#E5E7EB] pb-[8px] font-gilroy text-[8px] text-[#222222]">
                I hereby declare that the information provided above is true and correct to the best of my
                knowledge. I understand that any false information may result in termination of the rental
                agreement. I agree to abide by all rules and regulations set forth by the property management.
              </p>
            </div>

            <SignatureBlock />
            <PageFooter generatedOn={generatedOn} documentId={documentId} />
          </div>

          {/* Page 2 – rules */}
          <div ref={pageTwoRef} className={pageClass}>
            {RULES.map((section) => (
              <div key={section.title} className="mb-[12px]">
                <h3 className="mb-[4px] font-gilroy text-[11px] font-semibold text-[#222222]">
                  {section.title}
                </h3>
                <ol className="list-decimal pl-[18px] font-gilroy text-[9px] leading-[14px] text-[#222222]">
                  {section.items.map((item, index) => (
                    <li key={item}>
                      {item}
                      {section.bullets && index === 0 && (
                        <ul className="list-disc pl-[18px]">
                          {section.bullets.map((bullet) => (
                            <li key={bullet}>{bullet}</li>
                          ))}
                        </ul>
                      )}
                    </li>
                  ))}
                </ol>
              </div>
            ))}
            <SignatureBlock />
            <PageFooter generatedOn={generatedOn} documentId={documentId} />
          </div>
        </div>
      </div>
    </>
  );
}

AgreementTenantReport.propTypes = {
  show: PropTypes.bool.isRequired,
  onBack: PropTypes.func.isRequired,
  templateTitle: PropTypes.string,
};

export default AgreementTenantReport;
