/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent, waitFor, within, render, act } from "@testing-library/react";
import { Provider } from "react-redux";
import { createStore } from "redux";
import { MemoryRouter } from "react-router-dom";
import AddPg from "../../../Pages/PayingGuestFile/AddPg";
import { renderWithStore } from "../../testUtils";

vi.mock("browser-image-compression", () => ({
  default: vi.fn(async (f) => f),
}));

// Native select stand-in so the state can be chosen without driving react-select.
vi.mock("react-select", () => ({
  default: ({ options, onChange, value }) => (
    <select
      aria-label="state-native"
      value={value?.value || ""}
      onChange={(e) => onChange({ value: e.target.value })}
    >
      <option value="">--</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  ),
}));

const baseState = { UsersList: {}, PgList: {}, createAccount: {} };
const hostel = {
  hostelId: "h1",
  name: "Sunrise",
  mobile: "9876543210",
  emailId: "owner@sun.com",
  houseNo: "12A",
  street: "Main Rd",
  landmark: "Near Park",
  city: "Chennai",
  pincode: "600001",
  state: "Tamil Nadu",
  images: [{ id: 7, image: "http://img/1.png", name: "one" }],
};
const editState = { ...baseState, UsersList: { hostelList: [hostel] } };

const type = (id, value) => fireEvent.change(screen.getByTestId(id), { target: { value } });
const submit = () => fireEvent.click(screen.getByTestId("add-pg-create-paying-guest-btn"));

const setup = (props = {}, state = baseState) =>
  renderWithStore(<AddPg show handleClose={vi.fn()} {...props} />, { preloadedState: state });

const fillValid = () => {
  type("add-pg-paying-guest-name-input", "Green PG");
  type("add-pg-mobile-number-input", "9876543210");
  type("add-pg-pincode-input", "600001");
  type("add-pg-town-city-input", "Chennai");
  fireEvent.change(screen.getByLabelText("state-native"), { target: { value: "Kerala" } });
};

beforeEach(() => {
  globalThis.URL.createObjectURL = vi.fn(() => "blob:mock");
});

describe("AddPg", () => {
  it("renders nothing when show is false", () => {
    renderWithStore(<AddPg show={false} handleClose={vi.fn()} />, { preloadedState: baseState });
    expect(screen.queryByTestId("add-pg-create-paying-guest-btn")).not.toBeInTheDocument();
  });

  it("add mode shows title and empty submit lists required-field errors", () => {
    const { store } = setup();
    expect(screen.getByText("Add Paying Guest", { selector: "div" })).toBeInTheDocument();
    submit();
    expect(screen.getByText("Please Enter PG Name")).toBeInTheDocument();
    expect(screen.getByText("Please Enter Mobile No")).toBeInTheDocument();
    expect(screen.getByText("Please Enter Pincode")).toBeInTheDocument();
    expect(screen.getByText("Please Enter City")).toBeInTheDocument();
    expect(screen.getByText("Please Select State")).toBeInTheDocument();
    expect(screen.getByText("Please Fill In All The Required Fields")).toBeInTheDocument();
    expect(store.dispatched.some((a) => a.type === "CREATEPG")).toBe(false);
    expect(store.dispatched).toContainEqual({ type: "CLEAR_NETWORK_ERROR" });
  });

  it("sanitises mobile input and validates length", () => {
    setup();
    type("add-pg-mobile-number-input", "98ab");
    expect(screen.getByTestId("add-pg-mobile-number-input")).toHaveValue("");
    expect(screen.getByText("Please Enter Valid Mobile No")).toBeInTheDocument();
    type("add-pg-mobile-number-input", "98765");
    expect(screen.getByTestId("add-pg-mobile-number-input")).toHaveValue("98765");
    type("add-pg-mobile-number-input", "9876543210");
    expect(screen.queryByText("Please Enter Valid Mobile No")).not.toBeInTheDocument();
  });

  it("rejects a mobile number starting with 0 on submit", () => {
    setup();
    fillValid();
    type("add-pg-mobile-number-input", "0123456789");
    submit();
    expect(screen.getByText("Please Enter Valid Mobile No")).toBeInTheDocument();
  });

  it("only accepts up to 6 digits in pincode and flags short pincodes", () => {
    setup();
    type("add-pg-pincode-input", "12ab");
    expect(screen.getByTestId("add-pg-pincode-input")).toHaveValue("");
    type("add-pg-pincode-input", "123");
    expect(screen.getByText("Pin Code Must Be 6 Digits")).toBeInTheDocument();
    type("add-pg-pincode-input", "1234567");
    expect(screen.getByTestId("add-pg-pincode-input")).toHaveValue("123");
  });

  it("validates pincode rules on submit (leading zero, trailing 000)", () => {
    setup();
    fillValid();
    type("add-pg-pincode-input", "012345");
    submit();
    expect(screen.getByText("Pin Code cannot start with 0")).toBeInTheDocument();
    type("add-pg-pincode-input", "600000");
    submit();
    expect(screen.getByText("Last 3 digits cannot be 000")).toBeInTheDocument();
  });

  it("strips non-letters from city, lowercases email and validates it", () => {
    setup();
    type("add-pg-town-city-input", "Chen1nai#");
    expect(screen.getByTestId("add-pg-town-city-input")).toHaveValue("Chennai");
    type("add-pg-email-id-input", "BAD@x");
    expect(screen.getByTestId("add-pg-email-id-input")).toHaveValue("bad@x");
    expect(screen.getByText("Please Enter Valid Email Id")).toBeInTheDocument();
    type("add-pg-email-id-input", "Good@Mail.com");
    expect(screen.queryByText("Please Enter Valid Email Id")).not.toBeInTheDocument();
  });

  it("ignores disallowed characters in house number and flags street/landmark", () => {
    setup();
    type("add-pg-flat-house-no-building-company-input", "12@!");
    expect(screen.getByTestId("add-pg-flat-house-no-building-company-input")).toHaveValue("");
    type("add-pg-area-street-sector-village-input", "Rd$");
    expect(screen.getByText("Please Enter Valid Street Name")).toBeInTheDocument();
    type("add-pg-landmark-input", "Park*");
    expect(screen.getByText("Please Enter Valid Landmark")).toBeInTheDocument();
  });

  it("dispatches CREATEPG with the exact payload and shows loading", () => {
    const { store } = setup();
    fillValid();
    type("add-pg-email-id-input", "owner@green.in");
    type("add-pg-flat-house-no-building-company-input", "5B");
    type("add-pg-area-street-sector-village-input", "Lake Rd");
    type("add-pg-landmark-input", "Mall");
    submit();
    expect(store.dispatched).toContainEqual({
      type: "CREATEPG",
      payload: {
        mainImage: null,
        additionalImages: [],
        payloads: {
          hostelName: "Green PG",
          mobile: "9876543210",
          pincode: 600001,
          city: "Chennai",
          state: "Kerala",
          emailId: "owner@green.in",
          houseNo: "5B",
          street: "Lake Rd",
          landmark: "Mall",
        },
      },
    });
    expect(screen.getByTestId("add-pg-create-paying-guest-btn")).toBeDisabled();
    expect(screen.getByText(/Saving/)).toBeInTheDocument();
  });

  it("includes a picked main image and compressed gallery image in CREATEPG", async () => {
    const { store } = setup();
    fillValid();
    const main = new File(["m"], "main.png", { type: "image/png" });
    fireEvent.change(screen.getByTestId("add-pg-image-input-file"), { target: { files: [main] } });
    const gallery = new File(["g"], "g.png", { type: "image/png" });
    fireEvent.change(screen.getByTestId("add-pg-images-file-1"), { target: { files: [gallery] } });
    await waitFor(() => expect(screen.getByAltText("currentItem-image-1")).toBeInTheDocument());
    submit();
    const action = store.dispatched.find((a) => a.type === "CREATEPG");
    expect(action.payload.mainImage).toBe(main);
    expect(action.payload.additionalImages).toHaveLength(1);
    expect(action.payload.additionalImages[0].name).toBe("g.png");
  });

  it("edit mode prefills fields from the hostel list", () => {
    setup({ currentItem: { hostelId: "h1" } }, editState);
    expect(screen.getByText("Edit Paying Guest")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save Changes" })).toBeInTheDocument();
    expect(screen.getByTestId("add-pg-paying-guest-name-input")).toHaveValue("Sunrise");
    expect(screen.getByTestId("add-pg-mobile-number-input")).toHaveValue("9876543210");
    expect(screen.getByTestId("add-pg-email-id-input")).toHaveValue("owner@sun.com");
    expect(screen.getByTestId("add-pg-pincode-input")).toHaveValue("600001");
    expect(screen.getByTestId("add-pg-town-city-input")).toHaveValue("Chennai");
    expect(screen.getByLabelText("state-native")).toHaveValue("Tamil Nadu");
    expect(screen.getByAltText("currentItem-image-0")).toBeInTheDocument();
  });

  it("edit mode reports no changes, then dispatches UPDATEPG after an edit", () => {
    const { store } = setup({ currentItem: { hostelId: "h1" } }, editState);
    submit();
    expect(screen.getByText("No Changes Detected")).toBeInTheDocument();
    expect(store.dispatched.some((a) => a.type === "UPDATEPG")).toBe(false);

    type("add-pg-paying-guest-name-input", "Sunrise 2");
    submit();
    expect(store.dispatched).toContainEqual({
      type: "UPDATEPG",
      payload: {
        mainImage: null,
        hostelId: "h1",
        additionalImages: ["http://img/1.png"],
        payloads: {
          hostelName: "Sunrise 2",
          mobile: "9876543210",
          pincode: 600001,
          city: "Chennai",
          state: "Tamil Nadu",
          emailId: "owner@sun.com",
          houseNo: "12A",
          street: "Main Rd",
          landmark: "Near Park",
        },
      },
    });
    expect(screen.getByTestId("add-pg-create-paying-guest-btn")).toBeDisabled();
  });

  it("treats the literal 'undefined' email as empty when prefilling", () => {
    const state = {
      ...baseState,
      UsersList: { hostelList: [{ ...hostel, emailId: "undefined" }] },
    };
    setup({ currentItem: { hostelId: "h1" } }, state);
    expect(screen.getByTestId("add-pg-email-id-input")).toHaveValue("");
  });

  it("deleting a saved image dispatches DELETEHOSTELIMAGES", () => {
    const { store } = setup({ currentItem: { hostelId: "h1" } }, editState);
    fireEvent.mouseEnter(screen.getByAltText("currentItem-image-0").parentElement);
    fireEvent.click(screen.getByTestId("add-pg-delete-images-icon-0"));
    expect(store.dispatched).toContainEqual({
      type: "DELETEHOSTELIMAGES",
      payload: { imageId: 7, hostelId: "h1" },
    });
  });

  it("removing a freshly picked image clears the slot locally", async () => {
    const { store } = setup();
    fireEvent.change(screen.getByTestId("add-pg-images-file-0"), {
      target: { files: [new File(["g"], "g.png", { type: "image/png" })] },
    });
    const img = await screen.findByAltText("currentItem-image-0");
    fireEvent.mouseEnter(img.parentElement);
    fireEvent.click(screen.getByTestId("add-pg-delete-images-icon-0"));
    expect(screen.queryByAltText("currentItem-image-0")).not.toBeInTheDocument();
    expect(store.dispatched.some((a) => a.type === "DELETEHOSTELIMAGES")).toBe(false);
  });

  it("calls handleClose from the close icon", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("add-pg-close-icon"));
    expect(close).toHaveBeenCalledTimes(1);
  });

  it("stops the loading state on a success status code or network error", () => {
    const reducer = (state, action) =>
      action.type === "TEST_PATCH" ? { ...state, ...action.patch } : state;
    const store = createStore(reducer, baseState);
    render(
      <Provider store={store}>
        <MemoryRouter>
          <AddPg show handleClose={vi.fn()} />
        </MemoryRouter>
      </Provider>,
    );
    const btn = () => screen.getByTestId("add-pg-create-paying-guest-btn");

    fillValid();
    submit();
    expect(btn()).toBeDisabled();
    act(() => {
      store.dispatch({ type: "TEST_PATCH", patch: { PgList: { createPgStatusCode: 201 } } });
    });
    expect(btn()).not.toBeDisabled();

    submit();
    expect(btn()).toBeDisabled();
    act(() => {
      store.dispatch({ type: "TEST_PATCH", patch: { createAccount: { networkError: "down" } } });
    });
    expect(btn()).not.toBeDisabled();
    expect(within(btn()).getByText("Add Paying Guest")).toBeInTheDocument();
  });
});
