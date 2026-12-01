/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import Gallery from "../../../Pages/Settings/ManagePG/Gallery";
import { renderWithStore } from "../../testUtils";

const hostelList = [
  { hostelId: 1, images: [{ id: 101, image: "http://img/1.png" }, { id: 102, image: "http://img/2.png" }] },
  { hostelId: 2, images: [{ id: 201, image: "http://img/other.png" }] },
];

const setup = ({ selected = 1, pg = {} } = {}) =>
  renderWithStore(<Gallery />, {
    preloadedState: {
      login: { selectedHostel_Id: selected },
      UsersList: { hostelList },
      PgList: pg,
    },
  });

describe("Gallery", () => {
  it("shows only the selected hostel's images", () => {
    setup();
    const images = screen.getAllByAltText("Property");
    expect(images).toHaveLength(2);
    expect(images[0]).toHaveAttribute("src", "http://img/1.png");
  });

  it("shows only the add button when the hostel has no images", () => {
    setup({ selected: 99 });
    expect(screen.queryByAltText("Property")).not.toBeInTheDocument();
    expect(screen.getByText("Add image")).toBeInTheDocument();
    expect(screen.getByText("Max size 2 MB")).toBeInTheDocument();
  });

  it("opens the file picker from Add image", () => {
    setup();
    const input = screen.getByTestId("gallery-file-change-file");
    const click = vi.spyOn(input, "click");
    fireEvent.click(screen.getByTestId("gallery-upload-click-btn"));
    expect(click).toHaveBeenCalled();
  });

  it("dispatches UPDATEPG with the chosen file", () => {
    const { store } = setup();
    const file = new File(["x"], "pic.png", { type: "image/png" });
    fireEvent.change(screen.getByTestId("gallery-file-change-file"), { target: { files: [file] } });
    expect(store.dispatched).toContainEqual({
      type: "UPDATEPG",
      payload: { hostelId: 1, additionalImages: [file] },
    });
  });

  it("deletes an image and disables the other delete buttons", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("gallery-delete-image-btn-102"));
    expect(store.dispatched).toContainEqual({
      type: "DELETEHOSTELIMAGES",
      payload: { imageId: 102, hostelId: 1 },
    });
    expect(screen.getByTestId("gallery-delete-image-btn-101")).toBeDisabled();
  });

  it("refreshes the hostel list after an upload or delete succeeds", () => {
    const { store } = setup({ pg: { updatePgStatusCode: 200, dleteHostelImagesStatusCode: 200 } });
    expect(store.dispatched).toContainEqual({ type: "HOSTELLIST" });
    expect(store.dispatched).toContainEqual({ type: "REMOVE_UPDATE_PG" });
  });
});
