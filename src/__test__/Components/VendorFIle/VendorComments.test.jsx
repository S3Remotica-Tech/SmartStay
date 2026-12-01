/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import VendorComments from "../../../Pages/VendorFIle/VendorComments";
import { renderWithStore, permissionState } from "../../testUtils";

vi.mock("react-quill", () => ({
  default: ({ value, onChange, placeholder, "data-testid": testId }) => (
    <textarea
      data-testid={testId}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  ),
}));
vi.mock("react-quill/dist/quill.snow.css", () => ({}));
vi.mock("../../../Components/ApiPagination", () => ({
  default: ({ totalRecords }) => <div>records {totalRecords}</div>,
}));

const comments = [
  { id: 1, comment: "First note", createdAt: "01 Jan", createdBy: "Admin" },
  { id: 2, comment: "Second note", createdAt: "02 Jan", createdBy: "Staff" },
];

const setup = (ComplianceList = {}, flags) =>
  renderWithStore(<VendorComments />, {
    preloadedState: {
      ...permissionState("Vendor", flags),
      ComplianceList: { vendorOverview: { id: 7 }, ...ComplianceList },
    },
  });

describe("VendorComments", () => {
  it("loads comments for the vendor", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({
      type: "VENDOR_COMMENTS_SAGA",
      payload: { vendorId: 7, page: 1, size: expect.any(Number) },
    });
  });

  it("does not load comments without a vendor", () => {
    const { store } = renderWithStore(<VendorComments />, {
      preloadedState: { ...permissionState("Vendor"), ComplianceList: {} },
    });
    expect(store.dispatched).toHaveLength(0);
  });

  it("lists comments with author and date", () => {
    setup({ getVendorCommentsList: { comments, totalComments: 2 } });
    expect(screen.getByText("First note")).toBeInTheDocument();
    expect(screen.getByText("Added by Staff")).toBeInTheDocument();
    expect(screen.getByText("records 2")).toBeInTheDocument();
  });

  it("validates an empty comment", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("vendor-comments-add-comment-btn"));
    expect(screen.getByText("Please enter comments")).toBeInTheDocument();
    expect(store.dispatched.some((a) => a.type === "ADD_VENDOR_COMMENTS_SAGA")).toBe(false);
  });

  it("strips html and dispatches the add saga, then shows Adding...", () => {
    const { store } = setup();
    fireEvent.change(screen.getByTestId("vendor-comments-additional-comments-input"), {
      target: { value: "<p>Hello <b>world</b></p>" },
    });
    fireEvent.click(screen.getByTestId("vendor-comments-add-comment-btn"));
    expect(store.dispatched).toContainEqual({
      type: "ADD_VENDOR_COMMENTS_SAGA",
      payload: { comment: "Hello world", vendorId: 7 },
    });
    expect(screen.getByTestId("vendor-comments-add-comment-btn")).toHaveTextContent("Adding...");
    expect(screen.getByTestId("vendor-comments-add-comment-btn")).toBeDisabled();
  });

  it("edit switches to Save and dispatches the update saga", () => {
    const { store } = setup({ getVendorCommentsList: { comments } });
    fireEvent.click(screen.getByTestId("vendor-comments-btn-1"));
    expect(screen.getByTestId("vendor-comments-add-comment-btn")).toHaveTextContent("Save");
    fireEvent.click(screen.getByTestId("vendor-comments-add-comment-btn"));
    expect(store.dispatched).toContainEqual({
      type: "UPDATE_VENDOR_COMMENTS_SAGA",
      payload: { comment: "First note", commentId: 1 },
    });
  });

  it("delete opens the confirmation for that comment", () => {
    const { store } = setup({ getVendorCommentsList: { comments } });
    fireEvent.click(screen.getByTestId("vendor-comments-btn-2-2"));
    expect(screen.getByText("Delete Comment?")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("delete-comments-confirm-delete-btn"));
    expect(store.dispatched).toContainEqual({
      type: "DELETE_VENDOR_COMMENTS_SAGA",
      payload: { commentId: 2 },
    });
  });

  it("cancel closes the delete confirmation", () => {
    setup({ getVendorCommentsList: { comments } });
    fireEvent.click(screen.getByTestId("vendor-comments-btn-2-1"));
    fireEvent.click(screen.getByTestId("delete-comments-cancel-btn"));
    expect(screen.queryByText("Delete Comment?")).not.toBeInTheDocument();
  });

  it("disables add, edit and delete without permissions", () => {
    setup(
      { getVendorCommentsList: { comments } },
      { canRead: true, canWrite: false, canUpdate: false, canDelete: false },
    );
    expect(screen.getByTestId("vendor-comments-add-comment-btn")).toBeDisabled();
    expect(screen.getByTestId("vendor-comments-btn-1")).toBeDisabled();
    expect(screen.getByTestId("vendor-comments-btn-2-1")).toBeDisabled();
  });

  it("refreshes the list and clears the reducer after a successful add", () => {
    const { store } = setup({ addCommentsVendorstatusCode: 201 });
    expect(store.dispatched).toContainEqual({ type: "REMOVE_ADD_VENDOR_COMMENTS_REDUCER" });
    expect(store.dispatched.filter((a) => a.type === "VENDOR_COMMENTS_SAGA").length).toBeGreaterThanOrEqual(1);
  });
});
