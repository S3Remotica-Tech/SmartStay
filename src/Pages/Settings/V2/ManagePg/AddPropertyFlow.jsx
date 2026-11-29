import React, { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { createPortal } from "react-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import { DsButton, DsIcon, DsRoot } from "../../../../DesignSystem";
import { OnboardingProvider, useOnboarding } from "../../../OnboardingFile/OnboardingContext";
import OnboardingLayout from "../../../OnboardingFile/OnboardingLayout";
import Step1BasicDetails from "../../../OnboardingFile/Step1BasicDetails";
import Step2TaxInformation from "../../../OnboardingFile/Step2TaxInformation";
import Step3Media from "../../../OnboardingFile/Step3Media";
import Step4ServicesRules from "../../../OnboardingFile/Step4ServicesRules";
import { MAX_PROPERTY_IMAGES, MIN_PROPERTY_IMAGES, STEPS } from "../../../OnboardingFile/onboardingConfig";

// Same copy as the onboarding page (OnboardingPage.jsx).
const STEP_COPY = {
  basic: {
    title: "Add another property with smartstay",
    subtitle: "Tell us a bit about your new property",
  },
  tax: {
    title: "Provide your Tax information",
    subtitle: "If you collect a rent included with tax, Lets fill this....!",
  },
  media: {
    title: "List your Property Images",
    subtitle:
      MIN_PROPERTY_IMAGES > 0
        ? `Add at least ${MIN_PROPERTY_IMAGES} general images of the property`
        : `Add up to ${MAX_PROPERTY_IMAGES} general images of the property`,
  },
  services: {
    title: "Services & Rules",
    subtitle: "List the excess facilities & rules on your property",
  },
};

/** The onboarding steps, driven by local state instead of /onboarding/:step URLs. */
function Flow({ onClose }) {
  const { maxReachableStep, submit } = useOnboarding();
  const [requested, setRequested] = useState(0);
  // A step opens only once every earlier step is valid (same rule as onboarding).
  const index = Math.min(requested, maxReachableStep);
  const goTo = (i) => setRequested(i);
  const next = () => goTo(index + 1);
  const back = () => goTo(index - 1);
  const copy = STEP_COPY[STEPS[index].key];

  let content;
  switch (STEPS[index].key) {
    case "basic":
      content = <Step1BasicDetails key="basic" onNext={next} />;
      break;
    case "tax":
      content = <Step2TaxInformation key="tax" onNext={next} onBack={back} />;
      break;
    case "media":
      // Last step outside development (Services & Rules is dev only): submits.
      content = (
        <Step3Media
          key="media"
          onNext={next}
          onBack={back}
          onFinish={index === STEPS.length - 1 ? submit : undefined}
        />
      );
      break;
    default:
      content = <Step4ServicesRules key="services" onFinish={submit} onBack={back} />;
  }

  return (
    <OnboardingLayout
      activeIndex={index}
      maxReachable={maxReachableStep}
      onStepSelect={goTo}
      // Figma "Property Setup Add new" (7302:257421): only a "Back to settings" button in the
      // header, no Welcome / Logout menu. Your answers stay saved as a draft.
      headerAction={
        <DsButton onClick={onClose} title="Your answers are kept as a draft">
          <DsIcon src={ArrowLeftIcon} size={16} />
          Back to settings
        </DsButton>
      }
      title={copy.title}
      subtitle={copy.subtitle}
    >
      {content}
    </OnboardingLayout>
  );
}

Flow.propTypes = { onClose: PropTypes.func.isRequired };

/**
 * "Add property" on Manage PG: the new-property form from the onboarding
 * module (Basic details, Tax, Media, Services & Rules), full screen over the
 * app. Creating the property calls onCreated; "Back to settings" (or Esc) leaves, keeping the draft.
 */
function AddPropertyFlow({ onClose, onCreated }) {
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <DsRoot className="fixed inset-0 z-[1060] bg-white" role="dialog" aria-modal="true" aria-label="Add property">
      <OnboardingProvider onCompleted={onCreated}>
        <Flow onClose={onClose} />
      </OnboardingProvider>
    </DsRoot>,
    document.body,
  );
}

AddPropertyFlow.propTypes = {
  onClose: PropTypes.func.isRequired,
  onCreated: PropTypes.func.isRequired,
};

export default AddPropertyFlow;
