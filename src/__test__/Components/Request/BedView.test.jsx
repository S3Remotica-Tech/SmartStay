/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React, { useState } from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, act } from "@testing-library/react";
import { renderWithStore } from "../../testUtils";

vi.mock("../../../Pages/PayingGuestFile/NoticePeriod/ConfirmChangedBed", () => ({
  default: ({ currentBed, customer, handleClose }) => (
    <div data-testid="confirm-change-bed">
      bed {currentBed?.id} for {customer?.bedName}
      <button data-testid="confirm-change-bed-close" onClick={handleClose}>
        close
      </button>
    </div>
  ),
}));
vi.mock("../../../Pages/Request/Deny", () => ({
  default: ({ heading, handleClose }) => (
    <div data-testid="deny-dialog">
      {heading}
      <button data-testid="deny-dialog-close" onClick={handleClose}>
        close
      </button>
    </div>
  ),
}));

import BedView from "../../../Pages/Request/BedView";

const room = { id: 10 };

const beds = [
  { id: 1, roomId: 10, bedName: "B1", isOccupied: false },
  { id: 2, roomId: 10, bedName: "B2", isOccupied: true },
  { id: 3, roomId: 10, bedName: "B3", isOccupied: false, isBooked: true },
  { id: 4, roomId: 10, bedName: "B4", isOccupied: false, isBooked: true, onNotice: true },
];

const buildState = (PgList = {}) => ({
  PgList: {
    bedList: { 10: beds },
    roomsList: [{ id: 10 }],
    ...PgList,
  },
});

// The parent owns selectedBed; this harness keeps it in state like RoomView does.
function Harness({ initialSelected = null, onSelect = () => {} }) {
  const [selectedBed, setSelectedBed] = useState(initialSelected);
  return (
    <BedView
      room={room}
      selectedBed={selectedBed}
      setSelectedBed={(v) => {
        onSelect(v);
        setSelectedBed(v);
      }}
    />
  );
}

const setup = (PgList, props) => renderWithStore(<Harness {...props} />, { preloadedState: buildState(PgList) });
const bedImg = (id) => screen.queryByTestId(`bed-view-handleclick-bed-for-change-bed-img-10-${id}`);

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
});

describe("BedView", () => {
  it("loads the beds for the room", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({ type: "GETALLBEDSLIST", payload: { roomId: 10 } });
  });

  it("shows only the unoccupied beds", () => {
    setup();
    expect(screen.getByText("B1")).toBeInTheDocument();
    expect(screen.queryByText("B2")).not.toBeInTheDocument();
    expect(screen.getByText("B3")).toBeInTheDocument();
    expect(screen.getByText("B4")).toBeInTheDocument();
  });

  it("a bed with one status shows that status icon", () => {
    setup();
    const bed3 = bedImg(3).parentElement;
    expect(bed3.querySelectorAll('img[alt="Image"]')).toHaveLength(1);
  });

  it("a bed with several statuses shows a count, and the icons on hover", () => {
    setup();
    const badge = screen.getByText("2");
    fireEvent.mouseEnter(badge);
    expect(bedImg(4).parentElement.querySelectorAll('img[alt="Image"]')).toHaveLength(2);
    fireEvent.mouseLeave(screen.getByText((_, el) => el?.classList?.contains("w-[22px]")));
    expect(screen.getByText("2")).toBeInTheDocument();
  });

  it("'No beds available' when the room has no free bed", () => {
    setup({ bedList: { 10: [beds[1]], 11: [{ id: 9, roomId: 11, isOccupied: false }] }, roomsList: [{ id: 10 }, { id: 11 }] });
    expect(screen.getByText("No beds available")).toBeInTheDocument();
    expect(screen.queryByText("No Beds Available")).not.toBeInTheDocument();
  });

  describe("no free bed on the whole floor", () => {
    const full = { bedList: { 10: [beds[1]] }, roomsList: [{ id: 10 }] };

    it("shows the No Beds Available bar", () => {
      setup(full);
      expect(screen.getByText("No Beds Available")).toBeInTheDocument();
      expect(screen.getByText("Not available for this preference")).toBeInTheDocument();
    });

    it("Notify opens the Notify Tenant dialog", () => {
      setup(full);
      fireEvent.click(screen.getByTestId("bed-view-notify-btn"));
      expect(screen.getByTestId("deny-dialog")).toHaveTextContent("Notify Tenant");
      fireEvent.click(screen.getByTestId("deny-dialog-close"));
      expect(screen.queryByTestId("deny-dialog")).not.toBeInTheDocument();
    });
  });

  describe("choosing a bed", () => {
    it("selects the bed, loads its occupant and shows the tick", () => {
      const onSelect = vi.fn();
      const { store } = setup({}, { onSelect });
      fireEvent.click(bedImg(1));
      expect(onSelect).toHaveBeenCalledWith({ bedId: 1, roomId: 10 });
      expect(store.dispatched).toContainEqual({ type: "OCCUPIEDCUSTOMER", payload: { bedId: 1 } });
      expect(bedImg(1).parentElement.querySelector('img[alt="alt-image"]')).not.toBeNull();
    });

    it("shows the Continue bar with the room's sharing count", () => {
      setup();
      fireEvent.click(bedImg(1));
      expect(screen.getByText(/4 sharing/)).toBeInTheDocument();
      expect(screen.getByText("N/A | N/A | -", { exact: false })).toBeInTheDocument();
      expect(screen.getByTestId("bed-view-continue-btn")).toBeInTheDocument();
    });

    it("clicking the selected bed again unselects it", () => {
      const onSelect = vi.fn();
      setup({}, { onSelect });
      fireEvent.click(bedImg(1));
      fireEvent.click(bedImg(1));
      expect(onSelect).toHaveBeenLastCalledWith(null);
      expect(screen.queryByTestId("bed-view-continue-btn")).not.toBeInTheDocument();
    });

    it("shows the occupant's floor, room and bed once loaded, then clears the status", () => {
      const { store } = setup({
        OccupiedCustomerGetStatusCode: 200,
        OccupiedCustomer: { floorName: "Ground", roomName: "R1", bedName: "B9" },
      });
      act(() => vi.advanceTimersByTime(100));
      expect(store.dispatched).toContainEqual({ type: "CLEAR_OCCUPED_CUSTOMER_STATUSCODE" });
      fireEvent.click(bedImg(1));
      expect(screen.getByText("Ground | R1 | B9", { exact: false })).toBeInTheDocument();
    });

    it("Continue opens the confirm dialog with the chosen bed", () => {
      setup({
        OccupiedCustomerGetStatusCode: 200,
        OccupiedCustomer: { bedName: "B9" },
      });
      fireEvent.click(bedImg(3));
      fireEvent.click(screen.getByTestId("bed-view-continue-btn"));
      expect(screen.getByTestId("confirm-change-bed")).toHaveTextContent("bed 3 for B9");
    });

    it("closing the confirm dialog clears the selection", () => {
      const onSelect = vi.fn();
      setup({}, { onSelect });
      fireEvent.click(bedImg(1));
      fireEvent.click(screen.getByTestId("bed-view-continue-btn"));
      fireEvent.click(screen.getByTestId("confirm-change-bed-close"));
      expect(screen.queryByTestId("confirm-change-bed")).not.toBeInTheDocument();
      expect(onSelect).toHaveBeenLastCalledWith(null);
      expect(screen.queryByTestId("bed-view-continue-btn")).not.toBeInTheDocument();
    });
  });
});
