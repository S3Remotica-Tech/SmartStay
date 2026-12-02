/* eslint-disable react-hooks/exhaustive-deps */
import React, { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { useDispatch, useSelector } from "react-redux";
import {
  User,
  Call,
  Home2,
  Layer,
  Calendar,
  Money,
  Wallet,
  Coin,
  DocumentText,
  CloseCircle,
  Eye,
  TickCircle,
} from "iconsax-react";
import { BTN_PRIMARY, BTN_TERTIARY } from "../../Utils/ButtonStyles";
import AgreementTenantReport, { useAgreementTenantInfo } from "./AgreementTenantReport";

export const AGREEMENT_TEMPLATES = [
  {
    id: "long-stay",
    title: "Long Stay Agreement",
    description:
      "Standard 12-month rental agreement for long-stay tenants. Covers rent, deposit, house rules.",
  },
  {
    id: "guest-stay",
    title: "Guest Stay Policy",
    description:
      "Short-term guest stay document. Lightweight, covers basic terms and check-out conditions.",
  },
  {
    id: "student",
    title: "Student Accommodation Agreement",
    description:
      "Tailored for college students. Includes academic year terms, ID card requirements.",
  },
];

function InfoItem({ icon: Icon, label, value, testId }) {
  return (
    <div className="flex items-start gap-[12px] min-w-0" data-testid={testId}>
      <span className="flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-[8px] bg-[#EEF2FF]">
        <Icon size={16} color="#1E45E1" />
      </span>
      <div className="min-w-0">
        <p className="font-gilroy text-[11px] font-medium uppercase tracking-[0.4px] text-[#9CA3AF]">
          {label}
        </p>
        <p className="mt-[2px] break-words font-gilroy text-[15px] font-semibold text-[#222222]">
          {value || "-"}
        </p>
      </div>
    </div>
  );
}

InfoItem.propTypes = {
  icon: PropTypes.elementType.isRequired,
  label: PropTypes.string.isRequired,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  testId: PropTypes.string,
};

function AgreementGeneration({ show, onClose }) {
  const dispatch = useDispatch();
  const state = useSelector((state) => state);
  const tenantInfo = useAgreementTenantInfo();
  const [selectedTemplateId, setSelectedTemplateId] = useState(null);
  const [showReport, setShowReport] = useState(false);
  const [sending, setSending] = useState(false);

  const statusCode = state.UsersList?.agreementGenerateStatusCode;

  useEffect(() => {
    if (statusCode === 200) {
      setSending(false);
      dispatch({ type: "REMOVE_GENERATE_AGREEMENT" });
      handleClose();
    }
  }, [statusCode]);

  useEffect(() => {
    if (state.UsersList?.agreementGenerateError) {
      setSending(false);
      dispatch({ type: "REMOVE_GENERATE_AGREEMENT_ERROR" });
    }
  }, [state.UsersList?.agreementGenerateError]);

  const handleClose = () => {
    setShowReport(false);
    setSelectedTemplateId(null);
    setSending(false);
    onClose();
  };

  if (!show) return null;

  const hasSelection = !!selectedTemplateId;
  const templateTitle = AGREEMENT_TEMPLATES.find((t) => t.id === selectedTemplateId)?.title;

  const handleGenerate = () => {
    if (!hasSelection || sending) return;
    setSending(true);
    dispatch({
      type: "GENERATE_AGREEMENT_SAGA",
      payload: {
        hostelId: state.login.selectedHostel_Id,
        customerId: tenantInfo.customerId,
        templateId: selectedTemplateId,
      },
    });
  };

  if (showReport) {
    return (
      <AgreementTenantReport
        show
        onBack={() => setShowReport(false)}
        templateTitle={templateTitle}
      />
    );
  }

  return (
    <>
      <div
        data-testid="agreement-generation-backdrop"
        className="fixed inset-0 z-[1100] bg-black/40"
        onClick={handleClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="fixed right-0 top-0 z-[1110] flex h-full w-[640px] max-w-full flex-col bg-white font-gilroy shadow-xl"
      >
        <div className="flex items-center justify-between px-[24px] pb-[12px] pt-[24px]">
          <h2 className="font-gilroy text-[20px] font-semibold text-[#222222]">
            Agreement Generation
          </h2>
          <button
            type="button"
            data-testid="agreement-generation-close-btn"
            onClick={handleClose}
            aria-label="Close"
          >
            <CloseCircle size={24} color="#FF383C" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-[24px] pb-[16px]">
          <p className="mb-[12px] font-gilroy text-[14px] font-semibold text-[#222222]">
            Review Tenant Information
          </p>

          <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] rounded-[16px] bg-[#F5F7FB] p-[20px] sm:grid-cols-2">
            <InfoItem testId="agreement-generation-tenant-name" icon={User} label="Tenant Name" value={tenantInfo?.name} />
            <InfoItem testId="agreement-generation-mobile" icon={Call} label="Mobile" value={tenantInfo?.mobile} />
            <InfoItem testId="agreement-generation-property" icon={Home2} label="Property" value={tenantInfo?.property} />
            <InfoItem testId="agreement-generation-room-bed" icon={Layer} label="Room & Bed" value={tenantInfo?.roomBed} />
            <InfoItem testId="agreement-generation-checkin-date" icon={Calendar} label="Check-in Date" value={tenantInfo?.checkInDate} />
            <InfoItem testId="agreement-generation-monthly-rent" icon={Money} label="Monthly Rent" value={tenantInfo?.monthlyRent} />
            <InfoItem testId="agreement-generation-advance" icon={Wallet} label="Advance Amount" value={tenantInfo?.advance} />
            <InfoItem testId="agreement-generation-amenities" icon={Coin} label="Amenities" value={tenantInfo?.amenities} />
          </div>

          <p className="mb-[12px] mt-[24px] font-gilroy text-[14px] font-semibold text-[#222222]">
            Select Agreement Template
          </p>

          <div className="flex flex-col gap-[12px]">
            {AGREEMENT_TEMPLATES.map((template) => {
              const selected = selectedTemplateId === template.id;
              return (
                <button
                  key={template.id}
                  type="button"
                  data-testid={`agreement-generation-template-${template.id}-btn`}
                  onClick={() => setSelectedTemplateId(template.id)}
                  className={`flex w-full items-start gap-[12px] rounded-[12px] border-[1px] border-solid p-[16px] text-left transition-colors ${
                    selected
                      ? "!border-[#1E45E1] bg-[#F5F7FF]"
                      : "!border-[#E5E7EB] bg-white hover:bg-[#FAFAFA]"
                  }`}
                >
                  <span
                    className={`flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-[10px] ${
                      selected ? "bg-[#E4EAFF]" : "bg-[#F3F4F6]"
                    }`}
                  >
                    <DocumentText size={20} color={selected ? "#1E45E1" : "#4B5563"} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-[8px]">
                      <span className="font-gilroy text-[15px] font-semibold text-[#222222]">
                        {template.title}
                      </span>
                      {selected && (
                        <span className="inline-flex shrink-0 items-center gap-[4px] rounded-full bg-[#1E45E1] px-[10px] py-[2px] font-gilroy text-[12px] font-medium text-white">
                          <TickCircle size={12} color="#FFFFFF" />
                          Select
                        </span>
                      )}
                    </span>
                    <span className="mt-[4px] block font-gilroy text-[13px] font-medium text-[#6B7280]">
                      {template.description}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-end gap-[12px] border-t-[1px] border-solid border-[#E5E7EB] px-[24px] py-[16px]">
          <button
            type="button"
            data-testid="agreement-generation-full-preview-btn"
            disabled={!hasSelection}
            onClick={() => setShowReport(true)}
            className={BTN_TERTIARY}
          >
            <Eye size={16} color="#222222" />
            Full Preview
          </button>
          <button
            type="button"
            data-testid="agreement-generation-generate-send-btn"
            disabled={!hasSelection || sending}
            onClick={handleGenerate}
            className={BTN_PRIMARY}
          >
            {sending ? "Sending..." : "Generate & Send"}
          </button>
        </div>
      </div>
    </>
  );
}

AgreementGeneration.propTypes = {
  show: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default AgreementGeneration;
