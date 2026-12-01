/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { Provider } from "react-redux";
import { createStore } from "redux";
import { MemoryRouter } from "react-router-dom";

// Latest props handed to the Step 2 stub, so tests can drive its callbacks.
let step2Props = null;
const step2Api = {
  validate: vi.fn(() => true),
  getDraftFields: vi.fn(() => null),
  getSummary: vi.fn(() => ({ stay: "summary" })),
  canSubmit: vi.fn(() => true),
  submitCheckin: vi.fn(() => true),
  submitBooking: vi.fn(() => true),
};

vi.mock("../../../Pages/PayingGuestFile/AddTenantBookingCheckin", async () => {
  const React = await import("react");
  return {
    default: React.forwardRef(function Step2Stub(props, ref) {
      step2Props = props;
      React.useImperativeHandle(ref, () => step2Api);
      return (
        <div data-testid="step2-stub">
          <button data-testid="step2-next" onClick={props.onNext} />
          <button data-testid="step2-booking-tab" onClick={() => props.onFlowChange("booking")} />
          <button data-testid="step2-checkin-tab" onClick={() => props.onFlowChange("checkin")} />
        </div>
      );
    }),
  };
});

vi.mock("../../../Pages/PayingGuestFile/TenantPreview", () => ({
  default: (props) => (
    <div data-testid="preview-stub" data-flow={props.flow}>
      <button data-testid="preview-confirm" onClick={props.onConfirm} />
      <button data-testid="preview-edit-basic" onClick={() => props.onEdit(1)} />
      <button data-testid="preview-back" onClick={props.onBack} />
    </div>
  ),
}));

vi.mock("react-toastify", () => ({
  toast: { success: vi.fn(), warning: vi.fn(), error: vi.fn() },
}));

import { toast } from "react-toastify";
import AddTenant from "../../../Pages/PayingGuestFile/AddTenant";

// Mutable store: mimics the reducers AddTenant relies on (status codes reset by
// REMOVE_*, server errors cleared by CLEAR_*), and lets tests patch UsersList.
function renderTenant(props = {}, usersList = {}) {
  const dispatched = [];
  const reducer = (state, action) => {
    if (action?.type && !String(action.type).startsWith("@@redux")) dispatched.push(action);
    const patchUsers = (patch) => ({ ...state, UsersList: { ...state.UsersList, ...patch } });
    switch (action.type) {
      case "TEST_PATCH":
        return patchUsers(action.patch);
      case "REMOVE_SAVE_DRAFT_REDUCER":
        return patchUsers({ saveDreaftTenantSuccessCode: 0 });
      case "REMOVE_UPDATE_SAVE_DRAFT_REDUCER":
        return patchUsers({ updateSaveDreaftTenantStatus: 0 });
      case "CLEAR_PHONE_ERROR":
        return patchUsers({ phoneError: "" });
      case "CLEAR_EMAIL_ERROR":
        return patchUsers({ emailError: "" });
      case "REMOVE_TENANT_DRAFT_ERROR":
        return patchUsers({ draftSaveError: "" });
      default:
        return state;
    }
  };
  const store = createStore(reducer, {
    login: { selectedHostel_Id: "h1" },
    UsersList: usersList,
  });
  const handlers = {
    handleClose: vi.fn(),
    onTenantCreated: vi.fn(),
  };
  const utils = render(
    <Provider store={store}>
      <MemoryRouter>
        <AddTenant showMenu {...handlers} {...props} />
      </MemoryRouter>
    </Provider>,
  );
  const patch = (p) => act(() => store.dispatch({ type: "TEST_PATCH", patch: p }));
  const sent = (type) => dispatched.filter((a) => a.type === type);
  return { store, dispatched, sent, patch, handlers, ...utils };
}

const t = (id) => screen.getByTestId(id);
const type = (id, value) => fireEvent.change(t(id), { target: { value } });

const fillStepOne = ({ name = "asha", mobile = "9876543210", email } = {}) => {
  type("add-tenant-first-name-input", name);
  type("add-tenant-mobile-number-input", mobile);
  if (email) type("add-tenant-email-id-input", email);
};

// Step 1 -> Next -> server confirms the new draft -> Step 2.
const reachStepTwo = (ctx) => {
  fillStepOne();
  fireEvent.click(t("add-tenant-next-btn"));
  ctx.patch({ saveDreaftTenantSuccessCode: 201, draftTenantDetails: { customerId: "c1" } });
};

beforeEach(() => {
  // jsdom has no scrollIntoView; AddTenant calls it on every step change.
  Element.prototype.scrollIntoView = vi.fn();
  step2Props = null;
  vi.clearAllMocks();
  step2Api.validate.mockReturnValue(true);
  step2Api.getDraftFields.mockReturnValue(null);
  step2Api.getSummary.mockReturnValue({ stay: "summary" });
  step2Api.canSubmit.mockReturnValue(true);
  step2Api.submitCheckin.mockReturnValue(true);
  step2Api.submitBooking.mockReturnValue(true);
});

describe("AddTenant Step 1: validation and formatting", () => {
  it("renders nothing while showMenu is false", () => {
    const { container } = renderTenant({ showMenu: false });
    expect(container).toBeEmptyDOMElement();
  });

  it("shows required errors and does not save when Next is clicked empty", () => {
    const ctx = renderTenant();
    fireEvent.click(t("add-tenant-next-btn"));
    expect(screen.getByText("Please Enter First Name")).toBeInTheDocument();
    expect(screen.getByText("Please Enter Phone Number")).toBeInTheDocument();
    expect(ctx.sent("SAVE_DRAFT_SAGA")).toHaveLength(0);
    expect(t("add-tenant-next-btn")).toHaveTextContent("Next");
  });

  it("keeps only digits in the mobile field and flags a short number", () => {
    renderTenant();
    type("add-tenant-mobile-number-input", "98ab76");
    expect(t("add-tenant-mobile-number-input")).toHaveValue("9876");
    expect(screen.getByText("Please Enter Valid Mobile Number")).toBeInTheDocument();
    type("add-tenant-mobile-number-input", "9876543210");
    expect(screen.queryByText("Please Enter Valid Mobile Number")).not.toBeInTheDocument();
  });

  it("rejects a mobile number starting with 0 on Next", () => {
    const ctx = renderTenant();
    fillStepOne({ mobile: "0123456789" });
    fireEvent.click(t("add-tenant-next-btn"));
    expect(screen.getByText("Mobile number cannot start with 0")).toBeInTheDocument();
    expect(ctx.sent("SAVE_DRAFT_SAGA")).toHaveLength(0);
  });

  it("lower-cases the email and validates its format", () => {
    renderTenant();
    type("add-tenant-email-id-input", "Asha@Example.COM");
    expect(t("add-tenant-email-id-input")).toHaveValue("asha@example.com");
    expect(screen.queryByText(/Valid Email/i)).not.toBeInTheDocument();
    type("add-tenant-email-id-input", "asha@example");
    expect(screen.getByText(/Please Enter\s+Valid Email Id/i)).toBeInTheDocument();
  });

  it("ignores special characters in the first name", () => {
    renderTenant();
    type("add-tenant-first-name-input", "Asha");
    type("add-tenant-first-name-input", "Asha$%");
    expect(t("add-tenant-first-name-input")).toHaveValue("Asha");
  });
});

describe("AddTenant Step 1: Next saves the draft first", () => {
  it("dispatches SAVE_DRAFT_SAGA, shows Saving... and stays on Step 1 until the save succeeds", () => {
    const ctx = renderTenant();
    fillStepOne({ email: "asha@example.com" });
    fireEvent.click(t("add-tenant-next-btn"));

    const [action] = ctx.sent("SAVE_DRAFT_SAGA");
    expect(action.payload.hostelId).toBe("h1");
    expect(action.payload.request).toMatchObject({
      firstName: "Asha",
      mobile: "9876543210",
      emailId: "asha@example.com",
    });
    expect(t("add-tenant-next-btn")).toHaveTextContent("Saving...");
    expect(t("add-tenant-next-btn")).toBeDisabled();
    expect(screen.queryByTestId("step2-stub")).not.toBeInTheDocument();
  });

  it("advances to Step 2 once the draft is created and resets the save reducer", () => {
    const ctx = renderTenant();
    reachStepTwo(ctx);
    expect(t("step2-stub")).toBeInTheDocument();
    expect(ctx.sent("REMOVE_SAVE_DRAFT_REDUCER")).toHaveLength(1);
  });

  it("re-enables Next and stays on Step 1 when the draft save fails", () => {
    const ctx = renderTenant();
    fillStepOne();
    fireEvent.click(t("add-tenant-next-btn"));
    ctx.patch({ draftSaveError: "Server exploded" });
    expect(t("add-tenant-next-btn")).not.toBeDisabled();
    expect(t("add-tenant-next-btn")).toHaveTextContent("Next");
    expect(ctx.sent("REMOVE_TENANT_DRAFT_ERROR")).toHaveLength(1);
    expect(screen.queryByTestId("step2-stub")).not.toBeInTheDocument();
  });
});

describe("AddTenant Step 1: duplicate phone / email from the server", () => {
  it("shows the server error and clears it as soon as the mobile is edited", () => {
    const ctx = renderTenant({}, { phoneError: "Mobile number already exists" });
    expect(screen.getByText("Mobile number already exists")).toBeInTheDocument();

    type("add-tenant-mobile-number-input", "9876543210");
    expect(ctx.sent("CLEAR_PHONE_ERROR").length).toBeGreaterThan(0);
    expect(screen.queryByText("Mobile number already exists")).not.toBeInTheDocument();
  });

  it("does not save while the duplicate-mobile error is still present", () => {
    const ctx = renderTenant({}, { phoneError: "Mobile number already exists" });
    type("add-tenant-first-name-input", "Asha");
    fireEvent.click(t("add-tenant-next-btn"));
    expect(ctx.sent("SAVE_DRAFT_SAGA")).toHaveLength(0);
    expect(screen.getByText("Mobile number already exists")).toBeInTheDocument();
  });

  it("blocks Next on a duplicate email and unblocks after editing it", () => {
    const ctx = renderTenant({}, { emailError: "Email already exists" });
    fillStepOne();
    // Editing the mobile does not clear the email error.
    fireEvent.click(t("add-tenant-next-btn"));
    expect(ctx.sent("SAVE_DRAFT_SAGA")).toHaveLength(0);
    expect(screen.getByText("Email already exists")).toBeInTheDocument();

    type("add-tenant-email-id-input", "new@example.com");
    expect(screen.queryByText("Email already exists")).not.toBeInTheDocument();
    fireEvent.click(t("add-tenant-next-btn"));
    expect(ctx.sent("SAVE_DRAFT_SAGA")).toHaveLength(1);
  });
});

describe("AddTenant step order", () => {
  it("check-in flow goes 2 -> 3 (documents) -> 4 (preview), saving the draft on Step 3 Next", () => {
    const ctx = renderTenant();
    reachStepTwo(ctx);
    fireEvent.click(t("step2-next"));
    expect(t("add-tenant-next-from-step-three-btn")).toBeInTheDocument();

    fireEvent.click(t("add-tenant-next-from-step-three-btn"));
    const [update] = ctx.sent("UPDATE_SAVE_DRAFT_SAGA");
    expect(update.payload.customerId).toBe("c1");
    expect(t("add-tenant-next-from-step-three-btn")).toHaveTextContent("Saving...");

    ctx.patch({ updateSaveDreaftTenantStatus: 200, UpdateDraftTenantDetails: { customerId: "c1" } });
    expect(t("preview-stub")).toHaveAttribute("data-flow", "checkin");
  });

  it("booking flow skips the documents step and the stepper hides it", () => {
    const ctx = renderTenant();
    reachStepTwo(ctx);
    expect(screen.getByTestId("tenant-stepper-step-action-3")).toBeInTheDocument();
    fireEvent.click(t("step2-booking-tab"));
    expect(screen.queryByTestId("tenant-stepper-step-action-3")).not.toBeInTheDocument();

    fireEvent.click(t("step2-next"));
    expect(t("preview-stub")).toHaveAttribute("data-flow", "booking");
    expect(screen.queryByTestId("add-tenant-next-from-step-three-btn")).not.toBeInTheDocument();
  });

  it("bookingOnly starts in the booking flow", () => {
    renderTenant({ bookingOnly: true });
    expect(screen.getByText("Booking Tenant")).toBeInTheDocument();
    expect(screen.queryByTestId("tenant-stepper-step-action-3")).not.toBeInTheDocument();
  });

  it("clicking a completed stepper step goes back to it", () => {
    const ctx = renderTenant();
    reachStepTwo(ctx);
    fireEvent.click(t("tenant-stepper-step-action-1"));
    expect(t("add-tenant-first-name-input")).toHaveValue("asha");
  });
});

describe("AddTenant Step 3: guardians, jobs and skip", () => {
  const openStepThree = () => {
    const ctx = renderTenant();
    reachStepTwo(ctx);
    fireEvent.click(t("step2-next"));
    return ctx;
  };

  it("Additional adds a guardian row and Additional Job adds a job row", () => {
    openStepThree();
    expect(screen.queryByTestId("add-tenant-guardian-full-name-input-1")).not.toBeInTheDocument();
    fireEvent.click(t("add-tenant-additional-btn"));
    expect(t("add-tenant-guardian-full-name-input-1")).toBeInTheDocument();

    expect(screen.queryByTestId("add-tenant-company-college-name-input-1")).not.toBeInTheDocument();
    fireEvent.click(t("add-tenant-additional-job-btn"));
    expect(t("add-tenant-company-college-name-input-1")).toBeInTheDocument();
  });

  it("restricts the guardian name to letters", () => {
    openStepThree();
    type("add-tenant-guardian-full-name-input-0", "Ravi");
    type("add-tenant-guardian-full-name-input-0", "Ravi99");
    expect(t("add-tenant-guardian-full-name-input-0")).toHaveValue("Ravi");
  });

  it("blocks Next on an invalid guardian mobile without saving", () => {
    const ctx = openStepThree();
    type("add-tenant-mobile-no-input-0", "12345");
    fireEvent.click(t("add-tenant-next-from-step-three-btn"));
    expect(screen.getByText("Mobile number must be 10 digits")).toBeInTheDocument();
    expect(ctx.sent("UPDATE_SAVE_DRAFT_SAGA")).toHaveLength(0);
  });

  it("Skip for now moves to the preview without calling the API", () => {
    const ctx = openStepThree();
    fireEvent.click(t("add-tenant-skip-for-now-btn"));
    expect(t("preview-stub")).toBeInTheDocument();
    expect(ctx.sent("UPDATE_SAVE_DRAFT_SAGA")).toHaveLength(0);
  });
});

describe("AddTenant Save Draft, close and Unsaved Changes", () => {
  it("Save Draft is blocked by Step 1 validation", () => {
    const ctx = renderTenant();
    fireEvent.click(t("add-tenant-save-draft-btn"));
    expect(screen.getByText("Please Enter First Name")).toBeInTheDocument();
    expect(ctx.sent("SAVE_DRAFT_SAGA")).toHaveLength(0);
  });

  it("Save Draft creates the draft, shows Saving... and closes after success", () => {
    const ctx = renderTenant();
    fillStepOne();
    fireEvent.click(t("add-tenant-save-draft-btn"));
    expect(ctx.sent("SAVE_DRAFT_SAGA")).toHaveLength(1);
    expect(t("add-tenant-save-draft-btn")).toHaveTextContent("Saving...");
    expect(ctx.handlers.handleClose).not.toHaveBeenCalled();

    ctx.patch({ saveDreaftTenantSuccessCode: 201, draftTenantDetails: { customerId: "c9" } });
    expect(toast.success).toHaveBeenCalledWith("Draft saved");
    expect(ctx.handlers.handleClose).toHaveBeenCalledTimes(1);
  });

  it("closes immediately when nothing was entered", () => {
    const ctx = renderTenant();
    fireEvent.click(t("add-tenant-request-close-icon"));
    expect(ctx.handlers.handleClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("unsaved-changes-dialog-save-draft-btn")).not.toBeInTheDocument();
  });

  it("asks before closing a dirty form; Keep editing stays, Discard closes", () => {
    const ctx = renderTenant();
    type("add-tenant-first-name-input", "Asha");
    fireEvent.click(t("add-tenant-request-close-icon"));
    expect(ctx.handlers.handleClose).not.toHaveBeenCalled();

    fireEvent.click(t("unsaved-changes-dialog-keep-editing-btn"));
    expect(screen.queryByTestId("unsaved-changes-dialog-discard-btn")).not.toBeInTheDocument();

    fireEvent.click(t("add-tenant-request-close-icon"));
    fireEvent.click(t("unsaved-changes-dialog-discard-btn"));
    expect(ctx.handlers.handleClose).toHaveBeenCalledTimes(1);
  });

  it("Save Draft from the dialog saves the draft (valid form) and hides the dialog", () => {
    const ctx = renderTenant();
    fillStepOne();
    fireEvent.click(t("add-tenant-request-close-icon"));
    fireEvent.click(t("unsaved-changes-dialog-save-draft-btn"));
    expect(ctx.sent("SAVE_DRAFT_SAGA")).toHaveLength(1);
    expect(screen.queryByTestId("unsaved-changes-dialog-discard-btn")).not.toBeInTheDocument();
  });

  it("treats Step 2 as dirty even with an empty form", () => {
    const ctx = renderTenant();
    reachStepTwo(ctx);
    act(() => step2Props.handleClose());
    expect(ctx.handlers.handleClose).not.toHaveBeenCalled();
    expect(t("unsaved-changes-dialog-save-draft-btn")).toBeInTheDocument();
  });
});

describe("AddTenant final confirmation", () => {
  it("saves the draft, submits the check-in and shows the success popup", () => {
    const ctx = renderTenant();
    reachStepTwo(ctx);
    fireEvent.click(t("step2-next"));
    fireEvent.click(t("add-tenant-skip-for-now-btn"));

    fireEvent.click(t("preview-confirm"));
    expect(ctx.sent("UPDATE_SAVE_DRAFT_SAGA")).toHaveLength(1);
    expect(step2Api.submitCheckin).not.toHaveBeenCalled();

    ctx.patch({ updateSaveDreaftTenantStatus: 200, UpdateDraftTenantDetails: { customerId: "c1" } });
    expect(step2Api.submitCheckin).toHaveBeenCalledWith("c1");

    act(() => step2Props.onSubmitSuccess("checkin"));
    expect(screen.getByText("Tenant added successfully")).toBeInTheDocument();

    fireEvent.click(t("tenant-added-success-done-btn"));
    expect(ctx.handlers.onTenantCreated).toHaveBeenCalledWith("c1");
    expect(ctx.handlers.handleClose).toHaveBeenCalled();
  });

  it("returns to Step 2 without saving when the Step 2 form is invalid", () => {
    const ctx = renderTenant();
    reachStepTwo(ctx);
    fireEvent.click(t("step2-booking-tab"));
    fireEvent.click(t("step2-next"));
    step2Api.validate.mockReturnValue(false);
    fireEvent.click(t("preview-confirm"));
    expect(ctx.sent("UPDATE_SAVE_DRAFT_SAGA")).toHaveLength(0);
    expect(screen.queryByTestId("preview-stub")).not.toBeInTheDocument();
    expect(t("step2-stub").parentElement).not.toHaveClass("hidden");
  });

  it("Edit from the preview returns to Step 1 and Next jumps straight back to the preview", () => {
    const ctx = renderTenant();
    reachStepTwo(ctx);
    fireEvent.click(t("step2-booking-tab"));
    fireEvent.click(t("step2-next"));
    fireEvent.click(t("preview-edit-basic"));
    expect(t("add-tenant-first-name-input")).toBeInTheDocument();

    fireEvent.click(t("add-tenant-next-btn"));
    ctx.patch({ updateSaveDreaftTenantStatus: 200, UpdateDraftTenantDetails: { customerId: "c1" } });
    expect(t("preview-stub")).toBeInTheDocument();
  });
});

describe("AddTenant editing a saved draft", () => {
  const draft = (extra = {}) => ({
    customerId: "d7",
    firstName: "Meena",
    lastName: "K",
    mobileNo: "9123456780",
    emailId: "meena@example.com",
    address: { pincode: "600001", city: "Chennai" },
    guardians: [{ guardianFullName: "Raj", mobileNo: "9000000001" }],
    ...extra,
  });

  it("requests the draft by id and restores its fields on Step 1", () => {
    const ctx = renderTenant(
      { alreadySaveDraftTenantDetails: { customerId: "d7" } },
      { alreadyAvailableDraftTenantGetList: draft({ currentStep: 1 }) },
    );
    expect(ctx.sent("DRAFT_TENANT_LIST_SAGA")[0].payload).toBe("d7");
    expect(t("add-tenant-first-name-input")).toHaveValue("Meena");
    expect(t("add-tenant-last-name-input")).toHaveValue("K");
    expect(t("add-tenant-mobile-number-input")).toHaveValue("9123456780");
    expect(t("add-tenant-email-id-input")).toHaveValue("meena@example.com");
    expect(t("add-tenant-pincode-input")).toHaveValue("600001");
  });

  it("resumes on the saved step and updates (not recreates) the draft on Next", () => {
    const ctx = renderTenant(
      { alreadySaveDraftTenantDetails: { customerId: "d7" } },
      { alreadyAvailableDraftTenantGetList: draft({ currentStep: 3 }) },
    );
    expect(t("add-tenant-guardian-full-name-input-0")).toHaveValue("Raj");

    fireEvent.click(t("add-tenant-next-from-step-three-btn"));
    expect(ctx.sent("SAVE_DRAFT_SAGA")).toHaveLength(0);
    const [update] = ctx.sent("UPDATE_SAVE_DRAFT_SAGA");
    expect(update.payload.customerId).toBe("d7");
    expect(update.payload.request.firstName).toBe("Meena");
  });
});

describe("AddTenant scrolls back to the top on every step change", () => {
  // jsdom has no Element.scrollTo; record which element is scrolled and how.
  let scrolled;
  const originalScrollTo = Element.prototype.scrollTo;

  beforeEach(() => {
    scrolled = [];
    Element.prototype.scrollTo = vi.fn(function scrollTo(options) {
      scrolled.push({ element: this, options });
    });
  });

  afterEach(() => {
    Element.prototype.scrollTo = originalScrollTo;
  });

  const TOP = { top: 0, behavior: "smooth" };

  it("scrolls the form's scroll area (not the page) to the top", () => {
    renderTenant();
    expect(scrolled.length).toBeGreaterThan(0);
    const { element, options } = scrolled[scrolled.length - 1];
    expect(options).toEqual(TOP);
    expect(element.className).toContain("overflow-y-auto");
    expect(element.className).toContain("show-scrolls");
  });

  it("scrolls to the top when Next on Step 1 moves to Step 2", () => {
    const ctx = renderTenant();
    fillStepOne();
    fireEvent.click(t("add-tenant-next-btn"));
    const beforeSave = scrolled.length;
    // saving the draft has not changed the step yet, so nothing scrolls yet
    expect(scrolled).toHaveLength(beforeSave);
    ctx.patch({ saveDreaftTenantSuccessCode: 201, draftTenantDetails: { customerId: "c1" } });
    expect(scrolled.length).toBe(beforeSave + 1);
    expect(scrolled[scrolled.length - 1].options).toEqual(TOP);
  });

  it("scrolls to the top when Next on Step 2 moves to Step 3", () => {
    const ctx = renderTenant();
    reachStepTwo(ctx);
    const before = scrolled.length;
    fireEvent.click(t("step2-next"));
    expect(scrolled.length).toBe(before + 1);
    expect(scrolled[scrolled.length - 1].options).toEqual(TOP);
  });

  it("scrolls to the top when Next on Step 3 moves to the preview", () => {
    const ctx = renderTenant();
    reachStepTwo(ctx);
    fireEvent.click(t("step2-next"));
    fireEvent.click(t("add-tenant-next-from-step-three-btn"));
    const before = scrolled.length;
    ctx.patch({ updateSaveDreaftTenantStatus: 200, UpdateDraftTenantDetails: { customerId: "c1" } });
    expect(scrolled.length).toBe(before + 1);
    expect(t("preview-stub")).toBeInTheDocument();
  });

  it("scrolls to the top when going back through the stepper", () => {
    const ctx = renderTenant();
    reachStepTwo(ctx);
    const before = scrolled.length;
    fireEvent.click(t("tenant-stepper-step-action-1"));
    expect(scrolled.length).toBe(before + 1);
  });

  it("does not scroll when Next is blocked by validation", () => {
    renderTenant();
    const before = scrolled.length;
    fireEvent.click(t("add-tenant-next-btn")); // empty form
    expect(scrolled).toHaveLength(before);
  });

  it("scrolls the same area every time", () => {
    const ctx = renderTenant();
    reachStepTwo(ctx);
    fireEvent.click(t("step2-next"));
    const elements = new Set(scrolled.map((s) => s.element));
    expect(elements.size).toBe(1);
  });

  it("no longer scrolls individual step elements into view", () => {
    const ctx = renderTenant();
    reachStepTwo(ctx);
    fireEvent.click(t("step2-next"));
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
  });

  it("copes with a browser that has no Element.scrollTo", () => {
    Element.prototype.scrollTo = undefined;
    const ctx = renderTenant();
    expect(() => reachStepTwo(ctx)).not.toThrow();
  });
});
