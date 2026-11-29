import React, { useState } from "react";
import PropTypes from "prop-types";
import { useDispatch } from "react-redux";
import PropertyHero from "../hero/PropertyHero";
import {
  AddressCard,
  HouseRulesCard,
  PropertyDetailsCard,
  ServicesCard,
  TaxCard,
} from "../overview/OverviewCards";
import EditDetailsDrawer from "../overview/EditDetailsDrawer";
import EditTaxDrawer from "../overview/EditTaxDrawer";
import EditServicesDrawer from "../overview/EditServicesDrawer";
import EditRulesDrawer from "../overview/EditRulesDrawer";
import useServiceAction from "../hooks/useServiceAction";
import { SHOW_DUMMY_DATA, saveProfile, saveServicesRules, saveTax, updateDetails } from "../lib/managePgService";
import { splitMobile, typeBadge } from "../lib/managePgUtils";
import useDefaultCover from "../hooks/useDefaultCover";

const DETAIL_KEYS = ["name", "email", "houseNo", "street", "landmark", "city", "state", "pincode"];
const PROFILE_KEYS = ["propertyType", "audience", "flatBhk"];
const differs = (a, b) => String(a ?? "") !== String(b ?? "");
const NEEDS_DETAILS = ["roomCleaning", "food"];

/**
 * Overview tab (Figma 204:9037): hero, then Property details / Address /
 * Tax on the left and Services / House rules on the right. Each card's Edit
 * opens its drawer; a service switch saves at once.
 */
function OverviewTab({
  property,
  extras,
  extrasStatus,
  extrasError,
  onRetryExtras,
  onExtrasSaved,
  active,
  activeTenants,
  canEdit,
  onSwitch,
}) {
  const dispatch = useDispatch();
  const defaultCover = useDefaultCover(property.id);
  const [drawer, setDrawer] = useState(null); // { kind, section?, focusKey? }
  const toggleAction = useServiceAction();
  const saveAction = useServiceAction({ inline: true }); // a failed save is shown inside the open drawer
  const close = () => {
    saveAction.reset();
    setDrawer(null);
  };
  const services = extras?.services;

  // Only the parts that changed are sent: PUT /v2/hostel for name / contact /
  // address, the profile dummy for type / audience.
  const saveDetails = ({ details, profile }) =>
    saveAction.run(async () => {
      const detailsChanged =
        differs(splitMobile(property.mobile).local, details.mobile) ||
        DETAIL_KEYS.some((key) => differs(property[key], details[key]));
      const profileChanged = SHOW_DUMMY_DATA && PROFILE_KEYS.some((key) => differs(extras?.profile?.[key], profile[key]));
      if (detailsChanged) await updateDetails(dispatch, property, details);
      if (profileChanged) {
        await saveProfile(property.id, profile);
        onExtrasSaved("profile", profile);
      }
    }, "Property details saved");

  const saveTaxInfo = (tax) =>
    saveAction.run(async () => {
      await saveTax(property.id, tax);
      onExtrasSaved("tax", tax);
    }, "Tax information saved");

  const saveServices = (next, message) =>
    saveAction.run(async () => {
      await saveServicesRules(property.id, next);
      onExtrasSaved("services", next);
    }, message);

  const toggleService = (key, on) => {
    // Room cleaning / food need their details (frequency, meals) to be on.
    if (on && NEEDS_DETAILS.includes(key)) {
      setDrawer({ kind: "services", focusKey: key });
      return;
    }
    const next = NEEDS_DETAILS.includes(key)
      ? { ...services, [key]: { ...services[key], enabled: on } }
      : { ...services, [key]: on };
    toggleAction.run(async () => {
      await saveServicesRules(property.id, next);
      onExtrasSaved("services", next);
    }, on ? "Service turned on" : "Service turned off. It's hidden in the tenant app.");
  };

  const editDetails = (section) => setDrawer({ kind: "details", section });

  return (
    <>
      <PropertyHero
        property={property}
        typeLabel={extras?.profile ? typeBadge(extras.profile) : ""}
        active={active}
        activeTenants={activeTenants}
        canEdit={canEdit}
        editReady={!SHOW_DUMMY_DATA || extrasStatus === "ready"}
        defaultCover={defaultCover.key}
        onDefaultCover={defaultCover.choose}
        coverPhotoId={defaultCover.photoId}
        onCoverUploaded={() => defaultCover.choosePhoto("")}
        onEditDetails={() => editDetails("details")}
        onSwitch={onSwitch}
      />

      <div className="flex w-full flex-col items-start gap-[12px] xl:flex-row">
        <div className="flex w-full min-w-0 flex-1 flex-col gap-[12px]">
          <PropertyDetailsCard
            property={property}
            profile={extras?.profile}
            extrasStatus={extrasStatus}
            showProfile={SHOW_DUMMY_DATA}
            canEdit={canEdit}
            onEdit={() => editDetails("details")}
          />
          <AddressCard property={property} canEdit={canEdit} onEdit={() => editDetails("address")} />
          {SHOW_DUMMY_DATA && (
            <TaxCard
              tax={extras?.tax}
              status={extrasStatus}
              error={extrasError}
              onRetry={onRetryExtras}
              canEdit={canEdit}
              onEdit={() => setDrawer({ kind: "tax" })}
            />
          )}
        </div>
        {SHOW_DUMMY_DATA && (
        <div className="flex w-full min-w-0 flex-col gap-[12px] xl:w-[500px] xl:shrink-0">
          <ServicesCard
            services={services}
            status={extrasStatus}
            error={extrasError}
            onRetry={onRetryExtras}
            canEdit={canEdit}
            busy={toggleAction.busy}
            onToggle={toggleService}
            onEdit={() => setDrawer({ kind: "services" })}
          />
          <HouseRulesCard
            services={services}
            status={extrasStatus}
            error={extrasError}
            onRetry={onRetryExtras}
            canEdit={canEdit}
            onEdit={() => setDrawer({ kind: "rules" })}
          />
        </div>
        )}
      </div>

      {drawer?.kind === "details" && (
        <EditDetailsDrawer
          property={property}
          profile={extras?.profile}
          showProfile={SHOW_DUMMY_DATA}
          section={drawer.section}
          error={saveAction.error}
          onSave={saveDetails}
          onClose={close}
        />
      )}
      {drawer?.kind === "tax" && extras && (
        <EditTaxDrawer
          property={property}
          tax={extras.tax}
          error={saveAction.error}
          onSave={saveTaxInfo}
          onClose={close}
        />
      )}
      {drawer?.kind === "services" && services && (
        <EditServicesDrawer
          services={services}
          focusKey={drawer.focusKey}
          error={saveAction.error}
          onSave={(next) => saveServices(next, "Services saved")}
          onClose={close}
        />
      )}
      {drawer?.kind === "rules" && services && (
        <EditRulesDrawer
          services={services}
          error={saveAction.error}
          onSave={(next) => saveServices(next, "House rules saved")}
          onClose={close}
        />
      )}
    </>
  );
}

OverviewTab.propTypes = {
  property: PropTypes.object.isRequired,
  extras: PropTypes.shape({
    profile: PropTypes.object,
    tax: PropTypes.object,
    services: PropTypes.object,
  }),
  extrasStatus: PropTypes.oneOf(["loading", "ready", "error"]).isRequired,
  extrasError: PropTypes.string,
  onRetryExtras: PropTypes.func.isRequired,
  onExtrasSaved: PropTypes.func.isRequired,
  active: PropTypes.bool,
  activeTenants: PropTypes.number,
  canEdit: PropTypes.bool,
  onSwitch: PropTypes.func.isRequired,
};

export default OverviewTab;
