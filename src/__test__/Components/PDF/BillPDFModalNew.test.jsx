/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach, beforeAll } from "vitest";
import { screen, fireEvent, act, render } from "@testing-library/react";
import { Provider } from "react-redux";
import { createStore } from "redux";
import { MemoryRouter } from "react-router-dom";
import { permissionState } from "../../testUtils";

const { navigate, ro, heightRef } = vi.hoisted(() => ({
  navigate: vi.fn(),
  ro: { cb: null, observe: vi.fn(), disconnect: vi.fn() },
  heightRef: { value: 1123 },
}));

vi.mock("react-router-dom", async (orig) => ({
  ...(await orig()),
  useNavigate: () => navigate,
}));

// Children are tested elsewhere: they only expose the props the card hands over.
vi.mock("../../../Pages/Bills/RecordPayment", () => ({
  default: ({ show, handleClose, selectedUserId, invoiceList }) => (
    <div data-testid="record-payment-stub">
      show={String(show)} user={selectedUserId} list={JSON.stringify(invoiceList)}
      <button data-testid="record-payment-close" onClick={handleClose}>
        close
      </button>
    </div>
  ),
}));
vi.mock("../../../Pages/Bills/RefundAmount", () => ({
  default: ({ handleClose, refundDetails }) => (
    <div data-testid="refund-stub">
      refund={refundDetails?.invoiceNumber}
      <button data-testid="refund-close" onClick={handleClose}>
        close
      </button>
    </div>
  ),
}));
vi.mock("../../../Pages/PDF/DiscountInvoice", () => ({
  default: ({ handleClose, isEdit, editData }) => (
    <div data-testid="discount-stub">
      isEdit={String(isEdit)} edit={JSON.stringify(editData)}
      <button data-testid="discount-close" onClick={handleClose}>
        close
      </button>
    </div>
  ),
}));
vi.mock("../../../Pages/PDF/WaiveOFFConfirm", () => ({
  default: ({ handleClose }) => (
    <div data-testid="waive-stub">
      <button data-testid="waive-close" onClick={handleClose}>
        close
      </button>
    </div>
  ),
}));
vi.mock("../../../Pages/Bookings/ApplyInvoices", () => ({
  default: ({ handleClose, advanceDetails, label }) => (
    <div data-testid="apply-booking-stub">
      label={label} adv={advanceDetails?.invoiceNumber}
      <button data-testid="apply-booking-close" onClick={handleClose}>
        close
      </button>
    </div>
  ),
}));
vi.mock("../../../Pages/Bills/ApplyAdvance", () => ({
  default: ({ handleClose, advanceDetails, label }) => (
    <div data-testid="apply-advance-stub">
      label={label} adv={advanceDetails?.invoiceNumber}
      <button data-testid="apply-advance-close" onClick={handleClose}>
        close
      </button>
    </div>
  ),
}));
vi.mock("../../../Pages/Bills/ApplyRetainerToInvoice", () => ({
  default: ({ handleClose, retainerDetails }) => (
    <div data-testid="apply-retainer-stub">
      retainer={retainerDetails?.invoiceNumber}
      <button data-testid="apply-retainer-close" onClick={handleClose}>
        close
      </button>
    </div>
  ),
}));
vi.mock("../../../Pages/PDF/AdvanceInvoicePDF", () => ({ default: () => <div data-testid="pdf-advance" /> }));
vi.mock("../../../Pages/PDF/RentInvoicePDF", () => ({ default: () => <div data-testid="pdf-rent" /> }));
vi.mock("../../../Pages/PDF/FinalSettlementInvoicePDF", () => ({ default: () => <div data-testid="pdf-final-new" /> }));
vi.mock("../../../Pages/PDF/FinalSettlementOldPDF", () => ({ default: () => <div data-testid="pdf-final-old" /> }));

import BillPDFModalNew from "../../../Pages/PDF/BillPDFModalNew";

beforeAll(() => {
  globalThis.ResizeObserver = class {
    constructor(cb) {
      ro.cb = cb;
    }
    observe(...a) {
      ro.observe(...a);
    }
    disconnect() {
      ro.disconnect();
    }
  };
  Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
    configurable: true,
    get() {
      return heightRef.value;
    },
  });
});

const baseDetails = () => ({
  invoiceNumber: "INV-1",
  invoiceId: "inv1",
  hostelId: "hd",
  customerInfo: { customerId: "c1" },
  configurations: { invoiceType: "Rent" },
  configInfo: { invoiceType: "Rent" },
  invoiceInfo: {
    paymentStatus: "Pending",
    status: "PENDING",
    finalAmount: 1000,
    totalAmount: 1000,
    balanceAmount: 900,
    isDiscounted: false,
    isAvanceAvailableForRedeem: true,
    canApplyToOtherInvoice: true,
    invoiceDate: "01 Jan 2026",
  },
  paymentHistory: [],
  refundHistory: [],
});

const withInfo = (info, extra = {}) => {
  const d = baseDetails();
  return { ...d, ...extra, invoiceInfo: { ...d.invoiceInfo, ...info } };
};

const makeStore = ({ details = baseDetails(), perms, subscription = true, hostelId = "h1", state = {} } = {}) => {
  const p = permissionState(
    "Invoice",
    { canRead: true, canWrite: true, canUpdate: true, canDelete: true, ...(perms || {}) },
    subscription,
  );
  const dispatched = [];
  const initial = {
    login: { selectedHostel_Id: hostelId },
    InvoiceList: { particularBillsDetails: details },
    UsersList: p.UsersList,
    AssetList: p.AssetList,
    createAccount: {},
    Booking: {},
    ...state,
  };
  const store = createStore((s = initial, action) => {
    if (action?.type && !String(action.type).startsWith("@@redux")) dispatched.push(action);
    if (action.type === "TEST_PATCH") {
      return { ...s, [action.slice]: { ...s[action.slice], ...action.patch } };
    }
    return s;
  });
  store.dispatched = dispatched;
  return store;
};

const setup = ({ rowData = { invoiceId: "rowInv" }, props = {}, ...opts } = {}) => {
  const store = makeStore(opts);
  const utils = render(
    <Provider store={store}>
      <MemoryRouter>
        <BillPDFModalNew rowData={rowData} {...props} />
      </MemoryRouter>
    </Provider>,
  );
  return { store, ...utils };
};

const patch = (store, slice, p) =>
  act(() => {
    store.dispatch({ type: "TEST_PATCH", slice, patch: p });
  });
const ofType = (store, t) => store.dispatched.filter((a) => a.type === t);
const tid = (id) => screen.getByTestId(id);
const q = (id) => screen.queryByTestId(id);
const click = (id) => fireEvent.click(tid(id));
const openDropdown = () => click("bill-pdfmodal-new-btn-2");
const openPanel = () => click("bill-pdfmodal-new-icon-3");

let openSpy;
beforeEach(() => {
  vi.useFakeTimers();
  navigate.mockClear();
  ro.observe.mockClear();
  ro.disconnect.mockClear();
  ro.cb = null;
  heightRef.value = 1123;
  openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("BillPDFModalNew header", () => {
  it("shows the invoice number", () => {
    setup();
    expect(screen.getByText("INV-1")).toBeInTheDocument();
  });

  it.each([
    [{ status: "PENDING", paymentStatus: "x" }, "Pending"],
    [{ status: "CANCELLED", paymentStatus: "x" }, "Cancelled"],
    [{ status: "Cancelled", paymentStatus: "x" }, "Cancelled"],
    [{ status: "PENDING REFUND", paymentStatus: "x" }, "Pending Refund"],
    [{ status: "PARTIAL_REFUND", paymentStatus: "x" }, "Partially Refunded"],
    [{ status: "REFUNDED", paymentStatus: "x" }, "Refunded"],
    [{ status: "PAID", paymentStatus: "x" }, "Paid"],
    [{ status: "OTHER", paymentStatus: "Partial Payment" }, "Partial Payment"],
    [{ status: undefined, paymentStatus: "Whatever" }, "Whatever"],
    [{ status: "OTHER", paymentStatus: undefined }, "OTHER"],
  ])("status chip for %j is %s", (info, label) => {
    setup({ details: withInfo(info) });
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it("uses the fallback grey dot for an unknown status label", () => {
    const { container } = setup({ details: withInfo({ status: "OTHER", paymentStatus: "Whatever" }) });
    expect(container.querySelector(".bg-gray-400")).toBeInTheDocument();
  });

  it("uses mapped dot colours (Paid is green)", () => {
    const { container } = setup({ details: withInfo({ status: "PAID", paymentStatus: "Paid" }) });
    expect(container.querySelector(".bg-\\[\\#10B981\\]")).toBeInTheDocument();
  });

  it("renders no chip when neither status exists", () => {
    const { container } = setup({ details: withInfo({ status: undefined, paymentStatus: undefined }) });
    expect(container.querySelector(".h-2.w-2")).toBeNull();
  });

  it("the refresh button is permanently disabled", () => {
    setup();
    expect(tid("bill-pdfmodal-new-btn")).toBeDisabled();
  });

  it("falls to the error boundary fallback if the details slice is missing", () => {
    const store = makeStore({ details: null });
    const { container } = render(
      <Provider store={store}>
        <MemoryRouter>
          <BillPDFModalNew rowData={{}} />
        </MemoryRouter>
      </Provider>,
    );
    expect(container.textContent).toContain("Something went wrong");
  });
});

describe("BillPDFModalNew close navigation", () => {
  it("default goes to the invoice list", () => {
    setup({ hostelId: "h9" });
    click("bill-pdfmodal-new-back-invoice-icon");
    expect(navigate).toHaveBeenCalledWith("/invoice/h9");
  });

  it("reports invoice register way", () => {
    setup({ hostelId: "h9", props: { isReportsInvoiceRegisterWay: true } });
    click("bill-pdfmodal-new-back-invoice-icon");
    expect(navigate).toHaveBeenCalledWith("/reports/invoice-register/h9");
  });

  it("tenant way goes to the tenant and refreshes the users list", () => {
    const { store } = setup({ props: { isTenantWay: true } });
    click("bill-pdfmodal-new-back-invoice-icon");
    expect(navigate).toHaveBeenCalledWith("/tenant/details/c1");
    expect(ofType(store, "UPDATE_USERSLIST_TRUE")).toHaveLength(1);
  });
});

describe("BillPDFModalNew download", () => {
  it("dispatches INVOICEPDF with the details invoice id and shows spinner", () => {
    const { store, container } = setup({ hostelId: "h1" });
    click("bill-pdfmodal-new-action");
    expect(ofType(store, "INVOICEPDF")).toEqual([
      { type: "INVOICEPDF", payload: { hostelId: "h1", invoiceId: "inv1" } },
    ]);
    expect(container.querySelector(".animate-spin")).toBeInTheDocument();
  });

  it("uses invoiceInfo.invoiceId then rowData.invoiceId as fallbacks", () => {
    const d = baseDetails();
    delete d.invoiceId;
    d.invoiceInfo.invoiceId = "infoInv";
    const a = setup({ details: d });
    click("bill-pdfmodal-new-action");
    expect(ofType(a.store, "INVOICEPDF")[0].payload.invoiceId).toBe("infoInv");
    a.unmount();

    const d2 = baseDetails();
    delete d2.invoiceId;
    const b = setup({ details: d2, rowData: { invoiceId: "rowInv" } });
    click("bill-pdfmodal-new-action");
    expect(ofType(b.store, "INVOICEPDF")[0].payload.invoiceId).toBe("rowInv");
  });

  it("does nothing without any invoice id", () => {
    const d = baseDetails();
    delete d.invoiceId;
    const { store } = setup({ details: d, rowData: {} });
    click("bill-pdfmodal-new-action");
    expect(ofType(store, "INVOICEPDF")).toHaveLength(0);
  });

  it("is blocked without read permission or subscription", () => {
    const a = setup({ perms: { canRead: false } });
    click("bill-pdfmodal-new-action");
    expect(ofType(a.store, "INVOICEPDF")).toHaveLength(0);
    expect(tid("bill-pdfmodal-new-action").className).toContain("cursor-not-allowed");
    a.unmount();
    const b = setup({ subscription: false });
    click("bill-pdfmodal-new-action");
    expect(ofType(b.store, "INVOICEPDF")).toHaveLength(0);
  });

  it("opens the pdf url on 200 and clears the status", () => {
    const { store, container } = setup();
    click("bill-pdfmodal-new-action");
    patch(store, "InvoiceList", { invoicePDF: "https://pdf/i.pdf", statusCodeForPDf: 200 });
    expect(openSpy).toHaveBeenCalledWith("https://pdf/i.pdf", "_blank");
    expect(ofType(store, "CLEAR_INVOICE_PDF_STATUS_CODE")).toHaveLength(1);
    expect(container.querySelector(".animate-spin")).toBeNull();
  });

  it("does not open anything on 200 without a url, nor on other codes", () => {
    const { store, container } = setup();
    click("bill-pdfmodal-new-action");
    patch(store, "InvoiceList", { statusCodeForPDf: 200 });
    expect(openSpy).not.toHaveBeenCalled();
    expect(container.querySelector(".animate-spin")).toBeInTheDocument();
    patch(store, "InvoiceList", { statusCodeForPDf: 500, invoicePDF: "x" });
    expect(openSpy).not.toHaveBeenCalled();
  });

  it.each([
    ["InvoiceList", { pdfErrorMessage: "boom" }],
    ["createAccount", { networkError: "net" }],
    ["InvoiceList", { sharePdfError: "share" }],
  ])("stops the spinner and clears errors on %s %j", (slice, p) => {
    const { store, container } = setup();
    click("bill-pdfmodal-new-action");
    patch(store, slice, p);
    expect(container.querySelector(".animate-spin")).toBeNull();
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(ofType(store, "REMOVE_PDF_ERROR")).toHaveLength(1);
    expect(ofType(store, "CLEAR_NETWORK_ERROR")).toHaveLength(1);
    expect(ofType(store, "REMOVE_SHARE_PDF_ERROR")).toHaveLength(1);
  });
});

describe("BillPDFModalNew share menu", () => {
  it("toggles with three entries", () => {
    setup();
    click("bill-pdfmodal-new-share-action");
    expect(screen.getByText("Send Mail")).toBeInTheDocument();
    expect(screen.getByText("Send SMS")).toBeInTheDocument();
    expect(screen.getByText("Send Whatsapp")).toBeInTheDocument();
    click("bill-pdfmodal-new-share-action");
    expect(screen.queryByText("Send Mail")).toBeNull();
  });

  it("whatsapp dispatches GETSHAREPDF, closes menu and shows spinner", () => {
    const { store, container } = setup({ hostelId: "h1" });
    click("bill-pdfmodal-new-share-action");
    click("bill-pdfmodal-new-action-2-whatsapp");
    expect(ofType(store, "GETSHAREPDF")).toEqual([
      { type: "GETSHAREPDF", payload: { hostelId: "h1", invoiceId: "inv1" } },
    ]);
    expect(screen.queryByText("Send Whatsapp")).toBeNull();
    expect(container.querySelector(".animate-spin")).toBeInTheDocument();
  });

  it("mail and sms only close the menu", () => {
    const { store } = setup();
    for (const key of ["mail", "sms"]) {
      click("bill-pdfmodal-new-share-action");
      click(`bill-pdfmodal-new-action-2-${key}`);
      expect(screen.queryByText("Send Mail")).toBeNull();
    }
    expect(ofType(store, "GETSHAREPDF")).toHaveLength(0);
  });

  it("items are disabled without permission", () => {
    const { store } = setup({ perms: { canRead: false } });
    click("bill-pdfmodal-new-share-action");
    const item = tid("bill-pdfmodal-new-action-2-whatsapp");
    expect(item.className).toContain("cursor-not-allowed");
    fireEvent.mouseEnter(item);
    fireEvent.click(item);
    expect(ofType(store, "GETSHAREPDF")).toHaveLength(0);
    expect(screen.getByText("Send Whatsapp")).toBeInTheDocument();
  });

  it("hover highlights and un-highlights an enabled item", () => {
    setup();
    click("bill-pdfmodal-new-share-action");
    const item = tid("bill-pdfmodal-new-action-2-sms");
    fireEvent.mouseEnter(item);
    expect(item.className).toContain("bg-[#1E45E1]");
    fireEvent.mouseLeave(item);
    expect(item.className).not.toContain("bg-[#1E45E1]");
  });

  it("outside mousedown closes it; mousedown on the last item (the ref holder) does not", () => {
    setup();
    click("bill-pdfmodal-new-share-action");
    fireEvent.mouseDown(tid("bill-pdfmodal-new-action-2-whatsapp"));
    expect(screen.getByText("Send Mail")).toBeInTheDocument();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByText("Send Mail")).toBeNull();
  });

  it("share success stops the spinner and clears the flag", () => {
    const { store, container } = setup();
    click("bill-pdfmodal-new-share-action");
    click("bill-pdfmodal-new-action-2-whatsapp");
    patch(store, "InvoiceList", { sharePdfSuccess: "ok" });
    expect(container.querySelector(".animate-spin")).toBeNull();
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(ofType(store, "REMOVE_GET_SHARE_PDF")).toHaveLength(1);
  });
});

describe("BillPDFModalNew preview", () => {
  it.each([
    ["Advance", {}, "pdf-advance"],
    ["Rent", {}, "pdf-rent"],
    ["Other", { isNewPattern: true }, "pdf-final-new"],
    ["Other", { isNewPattern: false }, "pdf-final-old"],
  ])("invoice type %s %j renders %s", (invoiceType, info, testId) => {
    const d = withInfo(info);
    d.configurations = { invoiceType };
    setup({ details: d });
    expect(tid(testId)).toBeInTheDocument();
    for (const other of ["pdf-advance", "pdf-rent", "pdf-final-new", "pdf-final-old"]) {
      if (other !== testId) expect(q(other)).toBeNull();
    }
  });

  const scaled = (container) => container.querySelector('[style*="transform-origin"]');
  const scaleOf = (el) => Number(/scale\(([^)]+)\)/.exec(el.getAttribute("style"))[1]);

  it("starts with scale 0 in jsdom (container width is 0)", () => {
    const { container } = setup();
    expect(scaleOf(scaled(container))).toBe(0);
  });

  it("fits the A4 page to the container on resize, capped at 1", () => {
    const { container } = setup();
    const preview = container.querySelector(".relative.flex-1") || container.querySelector("[class*='flex-1']");
    Object.defineProperty(preview, "clientWidth", { configurable: true, value: 414 });
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(scaleOf(scaled(container))).toBeCloseTo((414 - 20) / 794, 4);
    expect(scaled(container).parentElement.getAttribute("style")).toContain(`width: ${794 * ((414 - 20) / 794)}px`);

    Object.defineProperty(preview, "clientWidth", { configurable: true, value: 2000 });
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(scaleOf(scaled(container))).toBe(1);
  });

  it("tracks the content height through a ResizeObserver and disconnects on unmount", () => {
    const { container, unmount } = setup();
    expect(ro.observe).toHaveBeenCalled();
    const preview = container.querySelector("[class*='flex-1']");
    Object.defineProperty(preview, "clientWidth", { configurable: true, value: 2000 });
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    heightRef.value = 2000;
    act(() => {
      ro.cb();
    });
    expect(scaled(container).parentElement.getAttribute("style")).toContain("height: 2000px");
    unmount();
    expect(ro.disconnect).toHaveBeenCalled();
  });

  it("removes the resize listener on unmount", () => {
    const remove = vi.spyOn(window, "removeEventListener");
    const { unmount } = setup();
    unmount();
    expect(remove.mock.calls.some(([n]) => n === "resize")).toBe(true);
  });
});

describe("BillPDFModalNew footer visibility", () => {
  it("is hidden for a cancelled payment status", () => {
    setup({ details: withInfo({ paymentStatus: "Cancelled" }) });
    expect(q("bill-pdfmodal-new-active-tab-payments-action")).toBeNull();
  });

  it("is shown otherwise", () => {
    setup();
    expect(tid("bill-pdfmodal-new-active-tab-payments-action")).toBeInTheDocument();
  });
});

describe("BillPDFModalNew discount banner", () => {
  const discounted = (extra = {}) =>
    withInfo({ discountAmount: 250, isDiscounted: true }, { discountDetails: { id: "dd" }, ...extra });

  it("is not shown without a discount", () => {
    setup();
    expect(screen.queryByText("Discount Applied")).toBeNull();
  });

  it("shows the discount amount", () => {
    setup({ details: discounted() });
    expect(screen.getByText("Discount Applied")).toBeInTheDocument();
    expect(screen.getByText(/₹ 250/)).toBeInTheDocument();
    expect(screen.getByText("Were applied on this invoice")).toBeInTheDocument();
  });

  it("dots opens the menu; a window click closes it; clicks inside do not", () => {
    setup({ details: discounted() });
    click("bill-pdfmodal-new-icon");
    expect(tid("bill-pdfmodal-new-edit-refuse-with-invoice-action")).toBeInTheDocument();
    fireEvent.click(tid("bill-pdfmodal-new-edit-refuse-with-invoice-action"));
    expect(tid("bill-pdfmodal-new-edit-refuse-with-invoice-action")).toBeInTheDocument();
    fireEvent.click(document.body);
    expect(q("bill-pdfmodal-new-edit-refuse-with-invoice-action")).toBeNull();
  });

  it("dots toggles the menu closed again", () => {
    setup({ details: discounted() });
    click("bill-pdfmodal-new-icon");
    click("bill-pdfmodal-new-icon");
    expect(q("bill-pdfmodal-new-edit-refuse-with-invoice-action")).toBeNull();
  });

  it("Edit opens the discount form in edit mode with discountDetails", () => {
    setup({ details: discounted() });
    click("bill-pdfmodal-new-icon");
    click("bill-pdfmodal-new-edit-btn");
    expect(tid("discount-stub").textContent).toContain('isEdit=true edit={"id":"dd"}');
    expect(q("bill-pdfmodal-new-edit-refuse-with-invoice-action")).toBeNull();
    // banner hidden while the discount form is open
    expect(screen.queryByText("Discount Applied")).toBeNull();
    click("discount-close");
    expect(q("discount-stub")).toBeNull();
    expect(screen.getByText("Discount Applied")).toBeInTheDocument();
  });

  it("Edit falls back to invoiceInfo when no discountDetails", () => {
    const d = withInfo({ discountAmount: 250 });
    setup({ details: d });
    click("bill-pdfmodal-new-icon");
    click("bill-pdfmodal-new-edit-btn");
    expect(tid("discount-stub").textContent).toContain('"discountAmount":250');
  });

  it("Edit and Refuse are disabled without update/delete permission", () => {
    setup({ details: discounted(), perms: { canUpdate: false, canDelete: false } });
    click("bill-pdfmodal-new-icon");
    expect(tid("bill-pdfmodal-new-edit-btn")).toBeDisabled();
    expect(tid("bill-pdfmodal-new-refuse-with-invoice-btn")).toBeDisabled();
  });

  it("Refuse opens a confirm; Cancel closes it", () => {
    setup({ details: discounted() });
    click("bill-pdfmodal-new-icon");
    click("bill-pdfmodal-new-refuse-with-invoice-btn");
    expect(screen.getByText("Refuse Discount !")).toBeInTheDocument();
    expect(screen.getByText("Are you sure you want to refuse this discount?")).toBeInTheDocument();
    click("bill-pdfmodal-new-cancel-btn");
    expect(screen.queryByText("Refuse Discount !")).toBeNull();
  });

  it("confirming dispatches REFUSE_DISCOUNT and shows Refusing...", () => {
    const { store } = setup({ details: discounted(), hostelId: "h1" });
    click("bill-pdfmodal-new-icon");
    click("bill-pdfmodal-new-refuse-with-invoice-btn");
    click("bill-pdfmodal-new-refuse-btn");
    expect(ofType(store, "REFUSE_DISCOUNT")).toEqual([
      { type: "REFUSE_DISCOUNT", payload: { hostelId: "h1", invoiceId: "inv1" } },
    ]);
    expect(screen.getByText("Refusing...")).toBeInTheDocument();
    expect(tid("bill-pdfmodal-new-refuse-btn")).toBeDisabled();
  });

  it("confirming without a hostel id on the details does nothing", () => {
    const d = discounted();
    delete d.hostelId;
    const { store } = setup({ details: d });
    click("bill-pdfmodal-new-icon");
    click("bill-pdfmodal-new-refuse-with-invoice-btn");
    click("bill-pdfmodal-new-refuse-btn");
    expect(ofType(store, "REFUSE_DISCOUNT")).toHaveLength(0);
    expect(screen.getByText("Yes, Refuse")).toBeInTheDocument();
  });

  it("refuse success (204) closes the modal, refreshes the data and clears the flag", () => {
    const { store } = setup({ details: discounted(), hostelId: "h1" });
    click("bill-pdfmodal-new-icon");
    click("bill-pdfmodal-new-refuse-with-invoice-btn");
    click("bill-pdfmodal-new-refuse-btn");
    patch(store, "InvoiceList", { refuseDiscountStatus: 204 });
    expect(screen.queryByText("Refuse Discount !")).toBeNull();
    expect(ofType(store, "GETPARTICULARBILLSDETAILS")).toEqual([
      { type: "GETPARTICULARBILLSDETAILS", payload: { hostelId: "h1", invoiceId: "inv1" } },
    ]);
    expect(ofType(store, "ALL_BILLS_LIST_SAGA")).toEqual([
      { type: "ALL_BILLS_LIST_SAGA", payload: { hostelId: "h1" } },
    ]);
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(ofType(store, "REFUSE_DISCOUNT_REDUCER_CLEAR")).toHaveLength(1);
  });
});

describe("BillPDFModalNew credits banner", () => {
  it("is hidden without credits", () => {
    setup();
    expect(q("bill-pdfmodal-new-apply-now-action")).toBeNull();
  });

  it("shows credits and Apply Now opens the apply modal with label booking", () => {
    setup({ details: withInfo({ canRedeem: 1, avilableAmountToRedeem: 500 }) });
    expect(screen.getByText(/Credits Available :/).textContent).toContain("500");
    click("bill-pdfmodal-new-apply-now-action");
    expect(tid("apply-advance-stub").textContent).toContain("label=booking adv=INV-1");
    click("apply-advance-close");
    expect(q("apply-advance-stub")).toBeNull();
  });

  it("shows a dash when the available amount is missing", () => {
    setup({ details: withInfo({ canRedeem: 1 }) });
    expect(screen.getByText(/Credits Available :/).textContent).toContain("-");
  });

  it("Apply Now is inert without update permission", () => {
    setup({ details: withInfo({ canRedeem: 1 }), perms: { canUpdate: false } });
    click("bill-pdfmodal-new-apply-now-action");
    expect(q("apply-advance-stub")).toBeNull();
  });
});

describe("BillPDFModalNew history panel", () => {
  it("is collapsed initially and toggles with the arrows", () => {
    setup();
    expect(screen.queryByText("Balance Due")).toBeNull();
    openPanel();
    expect(screen.getByText("Balance Due")).toBeInTheDocument();
    click("bill-pdfmodal-new-icon-2");
    expect(screen.queryByText("Balance Due")).toBeNull();
  });

  it("opening/closing the panel also closes the share menu", () => {
    setup();
    click("bill-pdfmodal-new-share-action");
    openPanel();
    expect(screen.queryByText("Send Mail")).toBeNull();
    click("bill-pdfmodal-new-share-action");
    click("bill-pdfmodal-new-icon-2");
    expect(screen.queryByText("Send Mail")).toBeNull();
  });

  it("tab labels follow the sign of the amounts", () => {
    const a = setup();
    expect(screen.getByText("Payments Made")).toBeInTheDocument();
    a.unmount();
    const b = setup({ details: withInfo({ totalAmount: -5, finalAmount: 10 }) });
    expect(screen.getByText("Refund Made")).toBeInTheDocument();
    b.unmount();
    setup({ details: withInfo({ totalAmount: 5, finalAmount: -10 }) });
    expect(screen.getByText("Refund Made")).toBeInTheDocument();
  });

  it("clicking the Payments tab opens the panel and highlights the tab", () => {
    setup();
    click("bill-pdfmodal-new-active-tab-payments-action");
    expect(screen.getByText("No Data Found")).toBeInTheDocument();
    expect(tid("bill-pdfmodal-new-active-tab-payments-action").className).toContain("border-[#1E45E1]");
  });

  it("shows the payment history rows with fallbacks", () => {
    setup({
      details: {
        ...baseDetails(),
        paymentHistory: [
          { date: "01/01", transactionReferenceId: "T1", bankAccount: "HDFC", amount: 500 },
          { paidDate: "02/02", referenceNumber: "R2", bankAccount: "SBI", amount: 700 },
          { bankAccount: "Cash", amount: 0 },
        ],
      },
    });
    openPanel();
    expect(screen.queryByText("No Data Found")).toBeNull();
    for (const h of ["DATE", "REF NO", "PAYMENT MODE", "AMOUNT", "STATUS"]) {
      expect(screen.getByText(h)).toBeInTheDocument();
    }
    for (const t of ["01/01", "T1", "HDFC", "₹500", "02/02", "R2", "SBI", "₹700", "Cash", "₹0"]) {
      expect(screen.getByText(t)).toBeInTheDocument();
    }
    expect(screen.getAllByText("-").length).toBe(2);
    expect(screen.getAllByText("● Paid")).toHaveLength(3);
  });

  it("shows the refund history rows", () => {
    setup({
      details: {
        ...baseDetails(),
        refundHistory: [{ date: "03/03", referenceNumber: "RF", bankAccount: "ICICI", amount: 90 }],
      },
    });
    openPanel();
    expect(screen.getByText("RETURNED FROM")).toBeInTheDocument();
    expect(screen.getByText("ICICI")).toBeInTheDocument();
    expect(screen.getByText("₹90")).toBeInTheDocument();
    expect(screen.getByText("● Refunded")).toBeInTheDocument();
    expect(screen.queryByText("No Data Found")).toBeNull();
  });

  it("Deducted From tab lists redeemed invoices from amountSettled", () => {
    setup({
      details: withInfo({
        amountSettled: {
          redeemdList: [
            { redeemedOn: "04/04", invoiceNo: "INV-9", amount: 33 },
            { amount: 44 },
          ],
        },
      }),
    });
    click("bill-pdfmodal-new-deducted-from-action");
    expect(screen.getByText("AMOUNT APPLIED")).toBeInTheDocument();
    expect(screen.getByText("INV NO")).toBeInTheDocument();
    expect(screen.getByText("04/04")).toBeInTheDocument();
    expect(screen.getByText("INV-9")).toBeInTheDocument();
    expect(screen.getByText("33")).toBeInTheDocument();
    expect(screen.getByText("44")).toBeInTheDocument();
    expect(screen.getAllByText("-")).toHaveLength(2);
    expect(tid("bill-pdfmodal-new-deducted-from-action").className).toContain("border-[#1E45E1]");
  });

  it("Deducted From falls back to retainerApplied.redeemdList", () => {
    setup({
      details: withInfo({ retainerApplied: { redeemdList: [{ redeemedOn: "05/05", invoiceNo: "INV-R", amount: 11 }] } }),
    });
    click("bill-pdfmodal-new-deducted-from-action");
    expect(screen.getByText("INV-R")).toBeInTheDocument();
  });

  it("Deducted From shows an empty state", () => {
    setup();
    click("bill-pdfmodal-new-deducted-from-action");
    expect(screen.getByText("No Data Found")).toBeInTheDocument();
  });

  it("switching tabs swaps the content", () => {
    setup({
      details: { ...baseDetails(), paymentHistory: [{ date: "01/01", bankAccount: "HDFC", amount: 5 }] },
    });
    click("bill-pdfmodal-new-active-tab-payments-action");
    expect(screen.getByText("HDFC")).toBeInTheDocument();
    click("bill-pdfmodal-new-deducted-from-action");
    expect(screen.queryByText("HDFC")).toBeNull();
    click("bill-pdfmodal-new-active-tab-payments-action");
    expect(screen.getByText("HDFC")).toBeInTheDocument();
  });

  it("Balance Due shows finalAmount, falling back to balanceAmount", () => {
    const a = setup();
    openPanel();
    expect(screen.getByText("₹1000")).toBeInTheDocument();
    a.unmount();
    setup({ details: withInfo({ finalAmount: 0 }) });
    openPanel();
    expect(screen.getByText("₹900")).toBeInTheDocument();
  });
});

describe("BillPDFModalNew record payment", () => {
  it("is shown for a positive pending amount", () => {
    setup();
    expect(tid("bill-pdfmodal-new-record-payment-btn")).toBeInTheDocument();
  });

  it.each([
    ["finalAmount > 0 and PAID status with 0 total", { finalAmount: 10, status: "PAID", totalAmount: 0, paymentStatus: "Paid" }, false],
    ["finalAmount > 0 not paid", { finalAmount: 10, status: "PENDING", totalAmount: 0 }, true],
    ["total > 0 and payment pending", { finalAmount: 0, totalAmount: 10, status: "PAID", paymentStatus: "Pending" }, true],
    ["total > 0 but Paid", { finalAmount: 0, totalAmount: 10, status: "PAID", paymentStatus: "Paid" }, false],
    ["total > 0 but Cancelled", { finalAmount: 0, totalAmount: 10, status: "X", paymentStatus: "Cancelled" }, false],
    ["no amounts", { finalAmount: 0, totalAmount: 0, status: "X", paymentStatus: "Pending" }, false],
  ])("%s -> visible=%s", (_n, info, visible) => {
    setup({ details: withInfo(info) });
    expect(!!q("bill-pdfmodal-new-record-payment-btn")).toBe(visible);
  });

  it("opens RecordPayment with the invoice summary and closes with clears", () => {
    const { store } = setup();
    click("bill-pdfmodal-new-record-payment-btn");
    const text = tid("record-payment-stub").textContent;
    expect(text).toContain("user=c1");
    expect(text).toContain('{"balanceDue":1000,"invoiceId":"inv1","invoiceDate":"01 Jan 2026"}');
    click("record-payment-close");
    expect(q("record-payment-stub")).toBeNull();
    expect(ofType(store, "CLEAR_PAYABLE_AMOUNT")).toHaveLength(1);
    expect(ofType(store, "CLEAR_INVALID_DETAILS_ERROR")).toHaveLength(1);
    expect(ofType(store, "CLEAR_UNABLE_ADD_INVOICE_DETAILS")).toHaveLength(1);
  });

  it("prefers details.invoiceId/invoiceDate, falling back to invoiceInfo fields", () => {
    const d = withInfo({ finalAmount: 0, balanceAmount: 77, invoiceId: "infoId", invoiceDate: "infoDate", totalAmount: 5 });
    delete d.invoiceId;
    setup({ details: d });
    click("bill-pdfmodal-new-record-payment-btn");
    expect(tid("record-payment-stub").textContent).toContain(
      '{"balanceDue":77,"invoiceId":"infoId","invoiceDate":"infoDate"}',
    );
  });

  it("is disabled without update permission", () => {
    setup({ perms: { canUpdate: false } });
    expect(tid("bill-pdfmodal-new-record-payment-btn")).toBeDisabled();
    fireEvent.click(tid("bill-pdfmodal-new-record-payment-btn"));
    expect(q("record-payment-stub")).toBeNull();
  });
});

describe("BillPDFModalNew split dropdown", () => {
  it("toggles and closes on an outside mousedown", () => {
    setup();
    openDropdown();
    expect(tid("bill-pdfmodal-new-waive-off-btn")).toBeInTheDocument();
    fireEvent.mouseDown(document.body);
    expect(q("bill-pdfmodal-new-waive-off-btn")).toBeNull();
    openDropdown();
    openDropdown();
    expect(q("bill-pdfmodal-new-waive-off-btn")).toBeNull();
  });

  it("stays open on a mousedown inside the menu", () => {
    setup();
    openDropdown();
    fireEvent.mouseDown(tid("bill-pdfmodal-new-waive-off-btn"));
    expect(tid("bill-pdfmodal-new-waive-off-btn")).toBeInTheDocument();
  });

  it("Waive Off is permanently disabled so the waive modal cannot open", () => {
    setup();
    openDropdown();
    expect(tid("bill-pdfmodal-new-waive-off-btn")).toBeDisabled();
    fireEvent.click(tid("bill-pdfmodal-new-waive-off-btn"));
    expect(q("waive-stub")).toBeNull();
  });

  it("Adjust with Retainer opens the retainer modal for a non-advance invoice", () => {
    setup();
    openDropdown();
    click("bill-pdfmodal-new-adjust-with-retainer-btn");
    expect(tid("apply-retainer-stub").textContent).toContain("retainer=INV-1");
    click("apply-retainer-close");
    expect(q("apply-retainer-stub")).toBeNull();
  });

  it("Adjust with Retainer is disabled without redeemable advance or permission", () => {
    const a = setup({ details: withInfo({ isAvanceAvailableForRedeem: false }) });
    openDropdown();
    expect(tid("bill-pdfmodal-new-adjust-with-retainer-btn")).toBeDisabled();
    a.unmount();
    setup({ perms: { canUpdate: false } });
    openDropdown();
    expect(tid("bill-pdfmodal-new-adjust-with-retainer-btn")).toBeDisabled();
  });

  it("advance invoices get Apply to Invoice instead, opening the booking modal", () => {
    const d = baseDetails();
    d.configurations = { invoiceType: "Advance" };
    setup({ details: d });
    openDropdown();
    expect(q("bill-pdfmodal-new-adjust-with-retainer-btn")).toBeNull();
    click("bill-pdfmodal-new-apply-to-invoice-btn");
    expect(tid("apply-booking-stub").textContent).toContain("label=Advance adv=INV-1");
    click("apply-booking-close");
    expect(q("apply-booking-stub")).toBeNull();
  });

  it("Apply to Invoice (dropdown) is disabled when it cannot apply to others", () => {
    const d = withInfo({ canApplyToOtherInvoice: false });
    d.configurations = { invoiceType: "Advance" };
    setup({ details: d });
    openDropdown();
    expect(tid("bill-pdfmodal-new-apply-to-invoice-btn")).toBeDisabled();
  });

  it("Make Discount appears for a pending, payable, undiscounted rent invoice", () => {
    setup();
    openDropdown();
    click("bill-pdfmodal-new-make-discount-btn");
    expect(tid("discount-stub").textContent).toContain('isEdit=false edit=""');
    expect(q("bill-pdfmodal-new-make-discount-btn")).toBeNull();
    click("discount-close");
    expect(q("discount-stub")).toBeNull();
  });

  it.each([
    ["already discounted", { isDiscounted: true }, {}],
    ["not pending", { paymentStatus: "Partial Payment", status: "OPEN" }, {}],
    ["non-payable", { finalAmount: -5, totalAmount: -5 }, {}],
    ["non-rent type and configInfo", {}, { configurations: { invoiceType: "Other" }, configInfo: { invoiceType: "Other" } }],
  ])("Make Discount is hidden when %s", (_n, info, extra) => {
    setup({ details: withInfo(info, extra) });
    // the dropdown only exists when record payment does; for non-payable it is hidden entirely
    if (q("bill-pdfmodal-new-btn-2")) openDropdown();
    expect(q("bill-pdfmodal-new-make-discount-btn")).toBeNull();
  });

  it("Make Discount is visible for non-rent types when configInfo says Rent (isSettlement)", () => {
    setup({ details: withInfo({}, { configurations: { invoiceType: "Other" } }) });
    openDropdown();
    expect(tid("bill-pdfmodal-new-make-discount-btn")).toBeInTheDocument();
  });

  it("Make Discount is disabled without update permission", () => {
    setup({ perms: { canUpdate: false } });
    openDropdown();
    expect(tid("bill-pdfmodal-new-make-discount-btn")).toBeDisabled();
  });
});

describe("BillPDFModalNew adjust / apply (paid invoices)", () => {
  const paid = (extra = {}, info = {}) =>
    withInfo({ paymentStatus: "Paid", status: "PAID", finalAmount: 0, totalAmount: 0, ...info }, extra);

  it("non-advance: Adjust with Advance opens the apply-advance modal and closes the dropdown", () => {
    setup({ details: paid() });
    click("bill-pdfmodal-new-adjust-with-advance-btn");
    expect(tid("apply-advance-stub").textContent).toContain("label=Advance adv=INV-1");
    click("apply-advance-close");
    expect(q("apply-advance-stub")).toBeNull();
  });

  it("Adjust with Advance is disabled without redeemable advance or permission", () => {
    const a = setup({ details: paid({}, { isAvanceAvailableForRedeem: false }) });
    expect(tid("bill-pdfmodal-new-adjust-with-advance-btn")).toBeDisabled();
    fireEvent.click(tid("bill-pdfmodal-new-adjust-with-advance-btn"));
    expect(q("apply-advance-stub")).toBeNull();
    a.unmount();
    setup({ details: paid(), perms: { canUpdate: false } });
    expect(tid("bill-pdfmodal-new-adjust-with-advance-btn")).toBeDisabled();
  });

  it("advance invoice: Apply to Invoice opens the booking modal", () => {
    const d = paid();
    d.configurations = { invoiceType: "Advance" };
    setup({ details: d });
    expect(q("bill-pdfmodal-new-adjust-with-advance-btn")).toBeNull();
    click("bill-pdfmodal-new-apply-to-invoice-btn-2");
    expect(tid("apply-booking-stub").textContent).toContain("label=Advance adv=INV-1");
  });

  it("Apply to Invoice (paid) is disabled when it cannot apply", () => {
    const d = paid({}, { canApplyToOtherInvoice: false });
    d.configurations = { invoiceType: "Advance" };
    setup({ details: d });
    expect(tid("bill-pdfmodal-new-apply-to-invoice-btn-2")).toBeDisabled();
  });

  it("neither button shows when the invoice is not Paid", () => {
    setup();
    expect(q("bill-pdfmodal-new-adjust-with-advance-btn")).toBeNull();
    expect(q("bill-pdfmodal-new-apply-to-invoice-btn-2")).toBeNull();
  });
});

describe("BillPDFModalNew refund", () => {
  const refundable = (info = {}) => withInfo({ finalAmount: -300, totalAmount: -300, status: "PENDING", ...info });

  it("is hidden for positive amounts", () => {
    setup();
    expect(q("bill-pdfmodal-new-refund-amount-btn")).toBeNull();
  });

  it("shows for a negative final amount that is not REFUNDED, and opens RefundAmount", () => {
    setup({ details: refundable() });
    click("bill-pdfmodal-new-refund-amount-btn");
    expect(tid("refund-stub").textContent).toContain("refund=INV-1");
    click("refund-close");
    expect(q("refund-stub")).toBeNull();
  });

  it("is hidden for a REFUNDED negative final amount", () => {
    setup({ details: refundable({ status: "REFUNDED", totalAmount: -300, paymentStatus: "Paid" }) });
    expect(q("bill-pdfmodal-new-refund-amount-btn")).toBeNull();
  });

  it("shows for a negative total with Pending payment status", () => {
    setup({ details: withInfo({ finalAmount: 0, totalAmount: -50, status: "REFUNDED", paymentStatus: "Pending" }) });
    expect(tid("bill-pdfmodal-new-refund-amount-btn")).toBeInTheDocument();
  });

  it("is disabled without write permission", () => {
    setup({ details: refundable(), perms: { canWrite: false } });
    expect(tid("bill-pdfmodal-new-refund-amount-btn")).toBeDisabled();
  });
});

describe("BillPDFModalNew effects on server status codes", () => {
  const refreshed = (store) => {
    expect(ofType(store, "GETPARTICULARBILLSDETAILS")).toEqual([
      { type: "GETPARTICULARBILLSDETAILS", payload: { hostelId: "h1", invoiceId: "inv1" } },
    ]);
    expect(ofType(store, "ALL_BILLS_LIST_SAGA")).toEqual([
      { type: "ALL_BILLS_LIST_SAGA", payload: { hostelId: "h1" } },
    ]);
  };

  it("refund success closes the refund form, refreshes, then clears", () => {
    const d = withInfo({ finalAmount: -300, totalAmount: -300 });
    const { store } = setup({ details: d });
    click("bill-pdfmodal-new-refund-amount-btn");
    patch(store, "InvoiceList", { createRefundStatusCode: 200 });
    expect(q("refund-stub")).toBeNull();
    refreshed(store);
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(ofType(store, "REMOVE_CREATE_REFUND")).toHaveLength(1);
  });

  it("discount created closes the form, refreshes and clears without delay", () => {
    const { store } = setup();
    openDropdown();
    click("bill-pdfmodal-new-make-discount-btn");
    patch(store, "InvoiceList", { makeInvoiceDiscountStatus: 200 });
    expect(q("discount-stub")).toBeNull();
    refreshed(store);
    act(() => {
      vi.advanceTimersByTime(0);
    });
    expect(ofType(store, "REMOVE_INVOICE_DISCOUNT_REDUCER")).toHaveLength(1);
  });

  it("discount edited refreshes and clears after 100ms", () => {
    const { store } = setup();
    patch(store, "InvoiceList", { editInvoiceDiscountStatus: 200 });
    refreshed(store);
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(ofType(store, "REMOVE_EDIT_INVOICE_DISCOUNT_REDUCER")).toHaveLength(1);
  });

  it("apply-to-invoice success (201) refreshes and clears", () => {
    const { store } = setup({ state: { Booking: {} } });
    patch(store, "Booking", { applyinvoiceSuccessCode: 201 });
    refreshed(store);
    expect(ofType(store, "REMOVE_APPLY_INVOICE_REDUCER")).toHaveLength(1);
  });

  it("apply-retainer success (200) refreshes and clears", () => {
    const { store } = setup({ state: { Booking: {} } });
    patch(store, "Booking", { applyRetainerSuccessCode: 200 });
    refreshed(store);
    expect(ofType(store, "REMOVE_APPLY_RETAINER_REDUCER")).toHaveLength(1);
  });

  it("record payment update (200) refreshes", () => {
    const { store } = setup();
    patch(store, "InvoiceList", { RecordPaymentUpdateStatusCode: 200 });
    refreshed(store);
  });

  it("wrong status codes do not trigger refreshes", () => {
    const { store } = setup({ state: { Booking: {} } });
    patch(store, "InvoiceList", {
      createRefundStatusCode: 500,
      makeInvoiceDiscountStatus: 500,
      editInvoiceDiscountStatus: 500,
      refuseDiscountStatus: 200,
      RecordPaymentUpdateStatusCode: 500,
    });
    patch(store, "Booking", { applyinvoiceSuccessCode: 200, applyRetainerSuccessCode: 201 });
    expect(ofType(store, "GETPARTICULARBILLSDETAILS")).toHaveLength(0);
  });
});
