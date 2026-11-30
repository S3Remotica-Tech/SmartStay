/* eslint-disable react-hooks/exhaustive-deps */
import React, { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import "bootstrap/dist/css/bootstrap.min.css";
import { IoCloseOutline } from "react-icons/io5";

import PropTypes from "prop-types";
import Select from "react-select";
import { AddCircle, Trash } from "iconsax-react";
import ErrorMessage from "../../Components/ErrorMessage";
import {
  BILLING_UNITS,
  buildAmenityPayload,
  createEmptyPlan,
  fieldClass,
  getFormSnapshot,
  labelClass,
  planSelectStyles,
  toFormPlans,
} from "./amenityPlanUtils";

const planUnitSelectStyles = {
  ...planSelectStyles,
  // The drawer scrolls, so the menu is portalled to <body> above its z-index.
  menuPortal: (base) => ({ ...base, zIndex: 10001 }),
};

const planColumnLabel =
  "font-gilroy text-[11px] font-medium leading-[16px] text-[#99A1AF]";

// Used for both "Add Amenity" and "Edit Amenity" (editDetails present = edit).
function AddAmenities({ handleClose, hostelid, editDetails }) {
  const state = useSelector((state) => state);
  const isDev = import.meta.env.MODE === "development";
  const dispatch = useDispatch();
  const [amenity, setAmenity] = useState("");
  const [description, setDescription] = useState("");
  const [plans, setPlans] = useState(() => [createEmptyPlan()]);
  // { [planKey]: { amount: "Enter price" } }
  const [planErrors, setPlanErrors] = useState({});
  const amenityRef = useRef(null);
  const priceRefs = useRef({});
  const [isChecked, setIsChecked] = useState(false);
  const [isChangedError, setIsChangedError] = useState("");
  const [initialSnapshot, setInitialSnapshot] = useState(null);
  const [hostelError, setHostelError] = useState("");
  const [errorAmenity, setErrorAmenity] = useState("");
  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    if (editDetails) {
      const initial = {
        amenity: editDetails.amenityName || "",
        description: editDetails.description || "",
        plans: toFormPlans(editDetails),
        isChecked: !!editDetails.proRate,
      };

      setAmenity(initial.amenity);
      setDescription(initial.description);
      setPlans(initial.plans);
      setIsChecked(initial.isChecked);
      setInitialSnapshot(getFormSnapshot(initial));
    }
  }, [editDetails]);

  const clearFeedback = () => {
    setIsChangedError("");
    dispatch({ type: "REMOVE_ERROR_AMENITIES_SETTINGS" });
  };

  const handleAmenityChange = (e) => {
    let value = e.target.value;

    value = value.trimStart();
    value = value.replace(/\s+/g, " ");

    const pattern = /^[a-zA-Z\s]*$/;
    if (!pattern.test(value)) {
      return;
    }

    setAmenity(value);
    setErrorAmenity("");
    clearFeedback();
  };

  const handleDescriptionChange = (e) => {
    setDescription(e.target.value.trimStart());
    clearFeedback();
  };

  const handlePlansChange = (nextPlans) => {
    setPlans(nextPlans);
    setPlanErrors({});
    setIsChangedError("");
  };

  // ---- Pricing plan rows ([{ key, planName, amount, billingUnit }]) ----
  const updatePlanRow = (key, patch) =>
    handlePlansChange(
      plans.map((plan) => (plan.key === key ? { ...plan, ...patch } : plan)),
    );

  const removePlanRow = (key) => {
    const remaining = plans.filter((plan) => plan.key !== key);
    // The last row is cleared instead of removed, so one row is always shown.
    handlePlansChange(remaining.length ? remaining : [createEmptyPlan()]);
  };

  const addPlanRow = () => handlePlansChange([...plans, createEmptyPlan()]);

  const handleCloseForm = () => {
    handleClose();

    dispatch({ type: "REMOVE_ERROR_AMENITIES_SETTINGS" });
  };

  useEffect(() => {
    if (state.InvoiceList.amnitiessAddError) {
      setFormLoading(false);
    }
  }, [state.InvoiceList.amnitiessAddError]);

  const handleSubmit = () => {
    dispatch({ type: "REMOVE_ERROR_AMENITIES_SETTINGS" });
    let isValid = true;
    const focusedRef = { current: false };

    if (!hostelid) {
      setHostelError("Pleae Select a Hostel");
    }

    // Only two checks: amenity name and a price on every plan row.
    if (!amenity?.trim()) {
      setErrorAmenity("Please Enter Amenity");
      if (!focusedRef.current && amenityRef.current) {
        amenityRef.current.focus();
        focusedRef.current = true;
      }
      isValid = false;
    }

    const nextPlanErrors = {};
    plans.forEach((plan) => {
      if (!plan.amount) {
        nextPlanErrors[plan.key] = { amount: "Enter price" };
        const priceRef = priceRefs.current[plan.key];
        if (!focusedRef.current && priceRef) {
          priceRef.focus();
          focusedRef.current = true;
        }
        isValid = false;
      }
    });
    setPlanErrors(nextPlanErrors);

    if (isValid && initialSnapshot) {
      const current = getFormSnapshot({
        amenity,
        description,
        plans,
        isChecked,
      });
      if (current === initialSnapshot) {
        setIsChangedError("No Changes Detected");
        isValid = false;
      }
    }

    if (isValid) {
      const data = buildAmenityPayload({
        amenityName: amenity.trim(),
        description,
        plans,
        proRate: isChecked,
        legacyAmount: Number(editDetails?.amenityAmount) || 0,
      });


      if (editDetails) {
        dispatch({
          type: "AMENITIESUPDATE",
          payload: {
            hostelId: state.login.selectedHostel_Id,
            amenityId: editDetails.amenityId,
            data,
          },
        });
      } else {
        dispatch({
          type: "ADD_AMENITIY",
          payload: {
            hostelId: state.login.selectedHostel_Id,
            data,
          },
        });
      }
      setFormLoading(true);
    }
  };

  useEffect(() => {
    if (state.createAccount?.networkError) {
      setFormLoading(false);
      setTimeout(() => {
        dispatch({ type: "CLEAR_NETWORK_ERROR" });
      }, 3000);
    }
  }, [state.createAccount?.networkError]);

  return (
    <div className="fixed inset-0 z-[9999]">
      <div className="absolute inset-0 bg-black/50" />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={editDetails ? "Edit Amenity" : "Add Amenity"}
        className="absolute font-gilroy top-2 right-2 bottom-2 w-full max-w-[589px] bg-white rounded-[10px] shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)] flex flex-col overflow-hidden"
      >
        <div className="px-[24px] pt-[16px] pb-[17px] shrink-0 border-b-[1px] border-[#F3F4F6] flex items-start justify-between gap-[8px]">
          <div className="flex flex-col gap-[10px]">
            <h2 className="m-0 font-gilroy text-[20px] font-semibold leading-[24px] text-[#101828]">
              {editDetails ? "Edit Amenity" : "Add Amenity"}
            </h2>
            <p className="m-0 font-gilroy text-[14px] leading-[16px] text-[#6A7282]">
              {editDetails
                ? "Update this amenity and its pricing plans"
                : "Create a new amenity with its pricing plans"}
            </p>
          </div>

          <IoCloseOutline data-testid="add-amenities-close-icon"
            aria-label="Close"
            onClick={handleCloseForm}
            className="text-[#FF383C] text-[24px] cursor-pointer shrink-0"
          />
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-[24px] py-[20px] show-scrolls flex flex-col gap-[20px]">
          {hostelError && <ErrorMessage message={hostelError} type="error" />}

          <section className="flex flex-col gap-[16px]">
            <h3 className="m-0 font-gilroy text-[12px] font-semibold uppercase leading-[16px] tracking-[0.6px] text-[#99A1AF]">
              Basic Information
            </h3>

            <div className="flex flex-col gap-[10px]">
              <label htmlFor="amenity-name" className={labelClass}>
                Amenity Name <span className="text-[#FB2C36]">*</span>
              </label>
              <input data-testid="add-amenities-amenity-name-input"
                ref={amenityRef}
                id="amenity-name"
                type="text"
                placeholder="E.g. Laundry Service, Gym Access"
                value={amenity}
                onChange={handleAmenityChange}
                className={fieldClass("primary", !!errorAmenity)}
              />
              {errorAmenity && (
                <ErrorMessage message={errorAmenity} type="error" />
              )}
            </div>
            {isDev &&
              <div className="flex flex-col gap-[10px]">
                <label htmlFor="amenity-description" className={labelClass}>
                  Description
                </label>
                <textarea data-testid="add-amenities-description-textarea"
                  id="amenity-description"
                  rows={2}
                  placeholder="Short description of this amenity (1–2 lines)"
                  value={description}
                  onChange={handleDescriptionChange}
                  className={`${fieldClass("primary")} !h-[58px] py-[9px] resize-none leading-[20px] placeholder:text-[#99A1AF]`}
                />
              </div>
            }
          </section>

          <section className="flex flex-col gap-[16px]">
            <div className="flex flex-col gap-[4px]">
              <div className="flex items-center gap-[10px]">
                <h3 className="m-0 font-gilroy text-[16px] font-semibold uppercase leading-[16px] tracking-[0.6px] text-[#222222]">
                  Pricing Plans <span className="text-[#FB2C36]">*</span>
                </h3>
              </div>
              <p className="m-0 font-gilroy text-[12px] leading-[16px] text-[#6A7282]">
                Enter a price for each plan.
              </p>
            </div>

            <div className="flex flex-col gap-[16px]">
              <div className="hidden sm:flex items-center gap-[8px]">
                {isDev && (
                  <span className={`${planColumnLabel} flex-1 min-w-0`}>Plan Name</span>
                )}
                <span className={`${planColumnLabel} w-[112px] shrink-0`}>Price</span>
                {isDev && (
                  <span className={`${planColumnLabel} w-[128px] shrink-0`}>Billing Unit</span>
                )}
                <span className="w-[32px] shrink-0" />
              </div>

              {plans.map((plan, index) => {
                const rowErrors = planErrors?.[plan.key] || {};
                return (
                  <div key={plan.key}>
                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-[8px]">
                      {isDev && (
                        <input data-testid={`amenity-plan-rows-plan-name-e-g-standard-input-${plan.key}`}
                          type="text"
                          aria-label={`Plan name ${index + 1}`}
                          placeholder="Plan name (e.g. Standard)"
                          value={plan.planName}
                          maxLength={50}
                          onChange={(e) =>
                            updatePlanRow(plan.key, {
                              planName: e.target.value.trimStart().replace(/\s+/g, " "),
                            })
                          }
                          className={`${fieldClass("plan")} basis-full sm:basis-0 sm:flex-1 min-w-0`}
                        />
                      )}
                      <div className="relative w-[112px] shrink-0">
                        <span className="absolute left-[12px] top-1/2 -translate-y-1/2 font-gilroy text-[14px] text-[#6A7282] pointer-events-none">
                          ₹
                        </span>
                        <input data-testid={`amenity-plan-rows-update-row-input-${plan.key}`}
                          ref={(el) => {
                            priceRefs.current[plan.key] = el;
                          }}
                          type="text"
                          inputMode="numeric"
                          aria-label={`Price ${index + 1}`}
                          placeholder="0"
                          value={plan.amount}
                          onChange={(e) => {
                            if (!/^\d*$/.test(e.target.value)) return;
                            updatePlanRow(plan.key, { amount: e.target.value });
                          }}
                          className={`${fieldClass("plan", !!rowErrors.amount)} !pl-[29px]`}
                        />
                      </div>

                      {isDev && (
                        <>
                          <div className="w-[128px] shrink-0">
                            <div data-testid={`amenity-plan-rows-update-row-select-${plan.key}`} className="contents"><Select
                              aria-label={`Billing unit ${index + 1}`}
                              options={BILLING_UNITS}
                              value={BILLING_UNITS.find((u) => u.value === plan.billingUnit)}
                              onChange={(option) =>
                                updatePlanRow(plan.key, { billingUnit: option.value })
                              }
                              isSearchable={false}
                              styles={planUnitSelectStyles}
                              menuPortalTarget={document.body}
                              menuPosition="fixed"
                              menuPlacement="auto"
                            /></div>
                          </div>

                          <button data-testid={`amenity-plan-rows-remove-row-btn-${plan.key}`}
                            type="button"
                            aria-label={`Remove plan ${index + 1}`}
                            onClick={() => removePlanRow(plan.key)}
                            className="group flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-[8px] transition-colors hover:bg-[rgba(255,234,234,0.7)]"
                          >
                            <Trash
                              size={14}
                              className="text-[#6A7282] group-hover:text-[#FF383C]"
                            />
                          </button>
                        </>
                      )}
                    </div>

                    {rowErrors.amount && (
                      <ErrorMessage message={rowErrors.amount} type="error" />
                    )}
                  </div>
                );
              })}

              {isDev && (
                <button data-testid="amenity-plan-rows-add-new-row-btn"
                  type="button"
                  onClick={addPlanRow}
                  className="flex h-[32px] w-fit items-center justify-center gap-[9px] rounded-[4px] bg-[#F4F6FF] px-[14px] font-gilroy text-[13px] font-medium text-[#1E45E1] transition-colors hover:bg-[#E8ECFF]"
                >
                  <AddCircle size={17} color="#1E45E1" />
                  Add New Row
                </button>
              )}
            </div>
          </section>

        </div>

        {state.InvoiceList.amnitiessAddError && (
          <div className="flex justify-center items-center">
            <ErrorMessage
              message={state.InvoiceList.amnitiessAddError}
              type="error"
            />
          </div>
        )}
        {isChangedError && (
          <div className="flex justify-center items-center mt-1 mb-2">
            <ErrorMessage message={isChangedError} type="error" />
          </div>
        )}

        <div className="shrink-0 border-t-[1px] border-[#F3F4F6] bg-white px-[24px] pt-[17px] pb-[16px] flex items-center justify-end gap-[12px]">
          <button data-testid="add-amenities-cancel-btn"
            type="button"
            onClick={handleCloseForm}
            className="h-[36px] rounded-[12px] border-[1px] border-[rgba(0,0,0,0.1)] bg-white px-[17px] font-gilroy text-[14px] font-medium text-[#0A0A0A] transition-colors hover:bg-[#F9F9F9]"
          >
            Cancel
          </button>
          <button data-testid="add-amenities-submit-btn"
            type="button"
            disabled={formLoading}
            onClick={handleSubmit}
            className="h-[36px] rounded-[12px] bg-[#1E45E1] px-[20px] font-gilroy text-[14px] font-medium text-white flex items-center justify-center gap-[8px] transition-colors hover:bg-[#1638B5] disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {formLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Saving...</span>
              </>
            ) : editDetails ? (
              "Save Changes"
            ) : (
              "Add Amenity"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

AddAmenities.propTypes = {
  handleClose: PropTypes.func.isRequired,
  hostelid: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  editDetails: PropTypes.oneOfType([PropTypes.object, PropTypes.string]),
};

export default AddAmenities;
