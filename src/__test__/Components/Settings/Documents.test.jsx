/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import Documents from "../../../Pages/Settings/ManagePG/Documents";
import { renderWithStore } from "../../testUtils";

afterEach(() => vi.useRealTimers());

describe("Documents", () => {
  it("lists uploaded and missing documents", () => {
    renderWithStore(<Documents />);
    expect(screen.getByText("Rental Agreement")).toBeInTheDocument();
    expect(screen.getByText("agreement_v2.pdf")).toBeInTheDocument();
    expect(screen.getAllByText("Verified")).toHaveLength(2);
    expect(screen.getAllByText("Missing")).toHaveLength(2);
    expect(screen.getAllByText("Not uploaded")).toHaveLength(2);
  });

  it("offers view and download for uploaded and upload for missing", () => {
    renderWithStore(<Documents />);
    expect(screen.getByTestId("documents-view-btn-1")).toBeInTheDocument();
    expect(screen.getByTestId("documents-download-btn-1")).toBeInTheDocument();
    expect(screen.getByTestId("documents-upload-click-btn-5")).toBeInTheDocument();
    expect(screen.queryByTestId("documents-upload-click-btn-1")).not.toBeInTheDocument();
  });

  it("uploading a file for a missing document marks it uploaded", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2025, 5, 15));
    renderWithStore(<Documents />);
    fireEvent.click(screen.getByTestId("documents-upload-click-btn-5"));
    const file = new File([new Uint8Array(2048)], "licence.png", { type: "image/png" });
    fireEvent.change(screen.getByTestId("documents-file-change-file"), { target: { files: [file] } });
    expect(screen.getByText("licence.png")).toBeInTheDocument();
    expect(screen.getByText("2 KB")).toBeInTheDocument();
    expect(screen.getByText("PNG")).toBeInTheDocument();
    expect(screen.getByText("15 Jun 2025")).toBeInTheDocument();
    expect(screen.queryByTestId("documents-upload-click-btn-5")).not.toBeInTheDocument();
    expect(screen.getAllByText("Missing")).toHaveLength(1);
  });

  it("dropping a file fills the first missing document", () => {
    renderWithStore(<Documents />);
    const file = new File(["x"], "dropped.pdf", { type: "application/pdf" });
    fireEvent.drop(screen.getByTestId("documents-drop-files-here-or-action"), {
      dataTransfer: { files: [file] },
    });
    expect(screen.getByText("dropped.pdf")).toBeInTheDocument();
    expect(screen.getByTestId("documents-view-btn-5")).toBeInTheDocument();
  });

  it("clicking the drop zone opens the file picker for the first missing document", () => {
    renderWithStore(<Documents />);
    const input = screen.getByTestId("documents-file-change-file");
    const click = vi.spyOn(input, "click");
    fireEvent.click(screen.getByTestId("documents-drop-files-here-or-action"));
    expect(click).toHaveBeenCalled();
  });
});
