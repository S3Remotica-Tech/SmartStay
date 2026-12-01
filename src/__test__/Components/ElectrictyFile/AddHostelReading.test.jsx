/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";

vi.mock("antd", async () => {
  const React = await import("react");
  const dayjs = (await import("dayjs")).default;
  const DatePicker = React.forwardRef(function DatePicker(props, ref) {
    return (
      <input
        ref={ref}
        data-testid={props["data-testid"]}
        value={props.value ? props.value.format("YYYY-MM-DD") : ""}
        onChange={(e) => props.onChange(e.target.value ? dayjs(e.target.value) : null)}
      />
    );
  });
  return { DatePicker };
});

import AddHostelReading from "../../../Pages/ElectrictyFile/AddHostelReading";
import { renderWithStore } from "../../testUtils";

const setup = (props = {}, usersList = {}) =>
  renderWithStore(<AddHostelReading show handleClose={vi.fn()} {...props} />, {
    preloadedState: {
      login: { selectedHostel_Id: "h1" },
      UsersList: { getRoomReadingList: { hostelReadings: [{ lastReading: 450 }] }, ...usersList },
    },
  });

const typeReading = (v) =>
  fireEvent.change(screen.getByTestId("add-hostel-reading-reading-input"), { target: { value: v } });
const pickDate = (v) =>
  fireEvent.change(screen.getByTestId("add-hostel-reading-reading-date"), { target: { value: v } });
const submit = () => fireEvent.click(screen.getByTestId("add-hostel-reading-submit-btn"));

describe("AddHostelReading", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2025-03-10T10:00:00"));
  });
  afterEach(() => vi.useRealTimers());

  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Add Hostel Reading")).not.toBeInTheDocument();
  });

  it("shows the add form with the last reading", () => {
    setup();
    expect(screen.getByText("Add Hostel Reading")).toBeInTheDocument();
    expect(screen.getByText("450")).toBeInTheDocument();
    expect(screen.getByTestId("add-hostel-reading-submit-btn")).toHaveTextContent("Add");
  });

  it("validates required fields", () => {
    const { store } = setup();
    submit();
    expect(screen.getByText("Please enter reading")).toBeInTheDocument();
    expect(screen.getByText("Please select reading date")).toBeInTheDocument();
    expect(store.dispatched.find((a) => a.type === "ADDROOMREADING")).toBeUndefined();
  });

  it("ignores non numeric input", () => {
    setup();
    typeReading("12.5");
    expect(screen.getByTestId("add-hostel-reading-reading-input")).toHaveValue(12.5);
  });

  it("dispatches ADDROOMREADING and shows loading", () => {
    const { store, container } = setup();
    pickDate("2025-03-05");
    typeReading("500");
    submit();
    expect(store.dispatched).toContainEqual({
      type: "ADDROOMREADING",
      payload: { hostelId: "h1", reading: 500, readingDate: "05-03-2025" },
    });
    expect(screen.getByTestId("add-hostel-reading-submit-btn")).toBeDisabled();
    expect(container.querySelector(".animate-spin")).toBeInTheDocument();
  });

  it("edit mode prefills and reports no changes", () => {
    const { store } = setup({ editHostelReading: { id: "e1", entryDate: "05/03/2025", lastReading: 300 } });
    expect(screen.getByText("Edit Hostel Reading")).toBeInTheDocument();
    expect(screen.getByTestId("add-hostel-reading-reading-input")).toHaveValue(300);
    submit();
    expect(screen.getByText("No changes detected")).toBeInTheDocument();
    expect(store.dispatched.find((a) => a.type === "EDITHOSTELREADING")).toBeUndefined();
  });

  it("edit mode dispatches EDITHOSTELREADING", () => {
    const { store } = setup({ editHostelReading: { id: "e1", entryDate: "05/03/2025", lastReading: 300 } });
    typeReading("310");
    submit();
    expect(store.dispatched).toContainEqual({
      type: "EDITHOSTELREADING",
      payload: { hostelId: "h1", readingId: "e1", reading: 310, entryDate: "05-03-2025" },
    });
  });

  it("shows the API error", () => {
    setup({}, { roomReadingError: "Reading too low" });
    expect(screen.getByText("Reading too low")).toBeInTheDocument();
  });

  it("closes from the icon and cancel", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("add-hostel-reading-close-icon"));
    fireEvent.click(screen.getByTestId("add-hostel-reading-cancel-btn"));
    expect(close).toHaveBeenCalledTimes(2);
  });
});
