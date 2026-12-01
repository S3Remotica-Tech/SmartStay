/* eslint-env vitest */
import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import Overview from "../../../Pages/Settings/ManagePG/Overview";

const setup = () => render(<Overview />);

const id = (suffix) => screen.getByTestId(`overview-${suffix}`);
const queryId = (suffix) => screen.queryByTestId(`overview-${suffix}`);
const card = (title) => screen.getByText(title, { selector: "h3" }).closest("div.overflow-hidden");
// A service / rule block, found from its heading label.
const block = (name) => screen.getByText(name, { selector: "label" }).closest(".border-\\[\\#DCDCDC\\]");
const isSelected = (button) => button.className.includes("border-[#1E45E1]");
const hasTick = (button) => button.querySelector("svg") !== null;
const chip = (scope, label) => within(scope).getByText(label, { selector: "button" });

const SECTIONS = [
  { title: "Contact Info", toggle: "is-contact-info-open-btn", sample: "Property Name" },
  { title: "Address Details", toggle: "is-address-open-btn", sample: "TamilNadu, 600 119" },
  { title: "Business Details", toggle: "is-business-open-btn", sample: "GST IN" },
  { title: "Services", toggle: "is-services-open-btn", sample: "Room Cleaning" },
  { title: "Property Rules", toggle: "is-property-rules-open-btn", sample: "Essential Rules" },
];

describe("Overview", () => {
  describe("summary cards", () => {
    it("shows the four property figures", () => {
      setup();
      const cards = [
        ["Occupied Beds", "42"],
        ["Active Tenants", "38"],
        ["Total Rooms", "16"],
        ["Available Beds", "04"],
      ];
      cards.forEach(([label, value]) => {
        const c = screen.getByText(label).closest("div.rounded-lg");
        expect(within(c).getByText(value)).toBeInTheDocument();
      });
    });

    it("explains the occupied-beds figure with a sub label", () => {
      setup();
      expect(screen.getByText("of 60 total")).toBeInTheDocument();
    });

    it("shows a sub label only on the occupied-beds card", () => {
      setup();
      expect(screen.getAllByText(/of \d+ total/)).toHaveLength(1);
    });
  });

  describe("sections", () => {
    it("renders all five section headings, open by default", () => {
      setup();
      SECTIONS.forEach(({ title, sample }) => {
        expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
        expect(within(card(title)).getByText(sample)).toBeInTheDocument();
      });
    });

    it.each(SECTIONS)("$title collapses and opens again", ({ title, toggle, sample }) => {
      setup();
      fireEvent.click(id(toggle));
      expect(within(card(title)).queryByText(sample)).not.toBeInTheDocument();
      expect(screen.getByRole("heading", { name: title })).toBeInTheDocument(); // heading stays
      fireEvent.click(id(toggle));
      expect(within(card(title)).getByText(sample)).toBeInTheDocument();
    });

    it("collapses one section without touching the others", () => {
      setup();
      fireEvent.click(id("is-address-open-btn"));
      expect(within(card("Address Details")).queryByText("TamilNadu, 600 119")).not.toBeInTheDocument();
      SECTIONS.filter((s) => s.title !== "Address Details").forEach(({ title, sample }) =>
        expect(within(card(title)).getByText(sample)).toBeInTheDocument(),
      );
    });

    it("can have every section collapsed at once", () => {
      setup();
      SECTIONS.forEach(({ toggle }) => fireEvent.click(id(toggle)));
      SECTIONS.forEach(({ title, sample }) =>
        expect(within(card(title)).queryByText(sample)).not.toBeInTheDocument(),
      );
    });
  });

  describe("contact info", () => {
    it("shows the property, manager and contact details", () => {
      setup();
      const c = within(card("Contact Info"));
      [
        ["Property Name", "Royal grand Hostel"],
        ["Proprietor / Manager", "Charles Jebin S"],
        ["Contact No", "+91 98765 43287"],
        ["Mail ID", "management@royalres.com"],
      ].forEach(([label, value]) => {
        expect(c.getByText(label)).toBeInTheDocument();
        expect(c.getByText(value)).toBeInTheDocument();
      });
    });
  });

  describe("address details", () => {
    it("shows the address lines", () => {
      setup();
      const c = within(card("Address Details"));
      expect(c.getByText("No 11, South car Street, Ramakrishna Nagar,")).toBeInTheDocument();
      expect(c.getByText("7th Avenue, Near SBI Bank, Anna Nagar- Chennai,")).toBeInTheDocument();
      expect(c.getByText("TamilNadu, 600 119")).toBeInTheDocument();
    });

    it("embeds a map of the property", () => {
      setup();
      const map = screen.getByTitle("Property Location");
      expect(map.tagName).toBe("IFRAME");
      expect(map.getAttribute("src")).toContain("google.com/maps");
      expect(map.getAttribute("src")).toContain("output=embed");
      expect(map).toHaveAttribute("loading", "lazy");
    });

    it("removes the map when the section is collapsed", () => {
      setup();
      fireEvent.click(id("is-address-open-btn"));
      expect(screen.queryByTitle("Property Location")).not.toBeInTheDocument();
    });
  });

  describe("business details", () => {
    it("shows the GST, PAN and place of business", () => {
      setup();
      const c = within(card("Business Details"));
      expect(c.getByText("33LDAEV3105H9Z5")).toBeInTheDocument();
      expect(c.getByText("BVBPM6512L")).toBeInTheDocument();
      expect(c.getByText("Principal Place of Business")).toBeInTheDocument();
      expect(c.getByText(/No 11, South car Street, Ramakrishna Nagar,/)).toBeInTheDocument();
    });

    it("has no Edit button", () => {
      setup();
      expect(within(card("Business Details")).queryByText("Edit")).not.toBeInTheDocument();
    });
  });

  describe("services", () => {
    const SERVICES = [
      ["Room Cleaning", "House Keeping Services", true],
      ["Food", "Food Services", true],
      ["Wi-Fi / Internet", "Always available", false],
      ["Laundry", "Always available", false],
      ["Lift", "Always available", false],
      ["Maintenance", "On request", false],
    ];

    it("lists the six services with their descriptions", () => {
      setup();
      SERVICES.forEach(([name, description]) => {
        const b = within(block(name));
        expect(b.getByText(name)).toBeInTheDocument();
        expect(b.getByText(description)).toBeInTheDocument();
      });
    });

    it.each(SERVICES.map((s, i) => [s[0], i, s[2]]))("%s starts %s", (name, index, enabled) => {
      setup();
      expect(id(`services-btn-${index}`).className).toContain(enabled ? "bg-[#3157E8]" : "bg-[#BDBDBD]");
    });

    it("switches a service on and off", () => {
      setup();
      const toggle = id("services-btn-2"); // Wi-Fi, off
      fireEvent.click(toggle);
      expect(toggle.className).toContain("bg-[#3157E8]");
      expect(toggle.querySelector("span").className).toContain("right-[2px]");
      fireEvent.click(toggle);
      expect(toggle.className).toContain("bg-[#BDBDBD]");
      expect(toggle.querySelector("span").className).toContain("left-[2px]");
    });

    it("switches an enabled service off", () => {
      setup();
      fireEvent.click(id("services-btn-0"));
      expect(id("services-btn-0").className).toContain("bg-[#BDBDBD]");
    });

    it("keeps each service's switch independent", () => {
      setup();
      fireEvent.click(id("services-btn-3"));
      expect(id("services-btn-3").className).toContain("bg-[#3157E8]");
      expect(id("services-btn-2").className).toContain("bg-[#BDBDBD]");
      expect(id("services-btn-0").className).toContain("bg-[#3157E8]");
    });

    it("remembers the switches when the section is collapsed and reopened", () => {
      setup();
      fireEvent.click(id("services-btn-4"));
      fireEvent.click(id("is-services-open-btn"));
      fireEvent.click(id("is-services-open-btn"));
      expect(id("services-btn-4").className).toContain("bg-[#3157E8]");
    });

    describe("Room Cleaning frequency", () => {
      it("lists the five frequencies with Daily selected", () => {
        setup();
        const b = block("Room Cleaning");
        expect(within(b).getByText("Frequency")).toBeInTheDocument();
        ["Daily", "Weekly", "Weekly-twice", "Monthly", "On request"].forEach((label) =>
          expect(chip(b, label)).toBeInTheDocument(),
        );
        expect(isSelected(chip(b, "Daily"))).toBe(true);
        expect(hasTick(chip(b, "Daily"))).toBe(true);
        ["Weekly", "Weekly-twice", "Monthly", "On request"].forEach((label) => {
          expect(isSelected(chip(b, label))).toBe(false);
          expect(hasTick(chip(b, label))).toBe(false);
        });
      });

      it("does not change when a chip is clicked (display only)", () => {
        setup();
        const b = block("Room Cleaning");
        fireEvent.click(chip(b, "Monthly"));
        expect(isSelected(chip(b, "Monthly"))).toBe(false);
        expect(isSelected(chip(b, "Daily"))).toBe(true);
      });

      it("is shown only on the Room Cleaning service", () => {
        setup();
        expect(screen.getAllByText("Frequency")).toHaveLength(1);
      });
    });

    describe("Food", () => {
      it("shows what the rent includes, with Breakfast selected", () => {
        setup();
        const b = block("Food");
        expect(within(b).getByText("Includes in Rent")).toBeInTheDocument();
        expect(isSelected(chip(b, "Breakfast"))).toBe(true);
        expect(isSelected(chip(b, "Dinner"))).toBe(false);
      });

      it("shows the additional options, with 'On request / paid' selected", () => {
        setup();
        const b = block("Food");
        expect(within(b).getByText("Additional")).toBeInTheDocument();
        expect(isSelected(chip(b, "On request / paid"))).toBe(true);
      });

      it("lists Lunch under both Includes and Additional", () => {
        setup();
        expect(within(block("Food")).getAllByText("Lunch", { selector: "button" })).toHaveLength(2);
      });

      it("does not change when a chip is clicked (display only)", () => {
        setup();
        const b = block("Food");
        fireEvent.click(chip(b, "Dinner"));
        expect(isSelected(chip(b, "Dinner"))).toBe(false);
      });
    });

    it("shows no options for services without any", () => {
      setup();
      ["Wi-Fi / Internet", "Laundry", "Lift", "Maintenance"].forEach((name) =>
        expect(within(block(name)).queryAllByRole("button")).toHaveLength(1), // just the switch
      );
    });
  });

  describe("property rules", () => {
    it("lists the essential rules with No Smoking selected", () => {
      setup();
      const b = block("Essential Rules");
      expect(isSelected(id("no-smoking-btn"))).toBe(true);
      expect(hasTick(id("no-smoking-btn"))).toBe(true);
      ["no-drinking-btn", "non-veg-allowed-btn", "no-pets-btn"].forEach((t) => {
        expect(isSelected(id(t))).toBe(false);
        expect(hasTick(id(t))).toBe(false);
      });
      expect(within(b).getAllByRole("button")).toHaveLength(4);
      ["No Smoking", "No Drinking", "Non-Veg Allowed", "No Pets"].forEach((label) =>
        expect(within(b).getByText(label)).toBeInTheDocument(),
      );
    });

    it("lists the guest policy with No Guests selected", () => {
      setup();
      expect(isSelected(id("no-guests-btn"))).toBe(true);
      ["no-overnight-stay-btn", "same-gender-only-btn"].forEach((t) => expect(isSelected(id(t))).toBe(false));
      expect(within(block("Guest Policy")).getByText("No Overnight Stay")).toBeInTheDocument();
      expect(within(block("Guest Policy")).getByText("Same Gender Only")).toBeInTheDocument();
    });

    it("shows From / To fields for visiting hours and gate hours", () => {
      setup();
      const visiting = within(block("Guest Policy"));
      expect(visiting.getByText("Visiting Hours Until")).toBeInTheDocument();
      expect(visiting.getByText("From")).toBeInTheDocument();
      expect(visiting.getByText("To")).toBeInTheDocument();
      const gate = within(block("Gate Opening Hours"));
      expect(gate.getByText("From")).toBeInTheDocument();
      expect(gate.getByText("To")).toBeInTheDocument();
    });

    it("does not change when a rule is clicked (display only)", () => {
      setup();
      fireEvent.click(id("no-pets-btn"));
      fireEvent.click(id("no-smoking-btn"));
      expect(isSelected(id("no-pets-btn"))).toBe(false);
      expect(isSelected(id("no-smoking-btn"))).toBe(true);
    });
  });

  describe("Edit buttons", () => {
    it("are on Contact Info, Address Details, Services and Property Rules", () => {
      setup();
      ["edit-btn", "edit-btn-2", "edit-btn-3", "edit-btn-4"].forEach((t) =>
        expect(id(t)).toHaveTextContent("Edit"),
      );
      expect(within(card("Contact Info")).getByTestId("overview-edit-btn")).toBeInTheDocument();
      expect(within(card("Address Details")).getByTestId("overview-edit-btn-2")).toBeInTheDocument();
      expect(within(card("Services")).getByTestId("overview-edit-btn-3")).toBeInTheDocument();
      expect(within(card("Property Rules")).getByTestId("overview-edit-btn-4")).toBeInTheDocument();
    });

    it("do nothing yet", () => {
      setup();
      ["edit-btn", "edit-btn-2", "edit-btn-3", "edit-btn-4"].forEach((t) => {
        expect(() => fireEvent.click(id(t))).not.toThrow();
      });
      SECTIONS.forEach(({ title, sample }) =>
        expect(within(card(title)).getByText(sample)).toBeInTheDocument(),
      );
      expect(queryId("edit-btn-5")).not.toBeInTheDocument();
    });
  });
});
