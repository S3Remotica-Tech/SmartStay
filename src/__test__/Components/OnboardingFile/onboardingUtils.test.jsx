/* eslint-env vitest */
import { describe, it, expect, beforeEach } from "vitest";
import {
  isOnboardingComplete,
  pincodeError,
  validateBasic,
  validateTax,
  validateMedia,
  validateServices,
  formatBytes,
  imageFileError,
  resolveAudience,
  buildCreateHostelPayload,
  buildTaxPayload,
  buildServicesPayload,
  buildProfilePayload,
  formatPropertyAddress,
  loadDraft,
  saveDraft,
  clearDraft,
  saveLastStep,
  loadLastStep,
} from "../../../Pages/OnboardingFile/onboardingUtils";
import { EMPTY_DRAFT, STEPS } from "../../../Pages/OnboardingFile/onboardingConfig";

const clone = (o) => JSON.parse(JSON.stringify(o));

describe("isOnboardingComplete", () => {
  it("prefers the backend flag", () => {
    expect(isOnboardingComplete({ onboardingCompleted: false }, { hostelList: [1] })).toBe(false);
    expect(isOnboardingComplete({ onboardingCompleted: true }, { hostelList: [] })).toBe(true);
  });
  it("falls back to the hostel list", () => {
    expect(isOnboardingComplete({}, { hostelList: [{}] })).toBe(true);
    expect(isOnboardingComplete(undefined, { hostelList: [] })).toBe(false);
  });
  it("is unknown without data", () => {
    expect(isOnboardingComplete(undefined)).toBeNull();
  });
});

describe("pincodeError", () => {
  it.each([
    ["", "Please Enter Pincode"],
    ["12ab56", "Pin Code Must Be Numeric"],
    ["12345", "Pin Code Must Be Exactly 6 Digits"],
    ["000000", "Pin Code cannot be all zeros"],
    ["012345", "Pin Code cannot start with 0"],
    ["123000", "Last 3 digits cannot be 000"],
    ["560001", ""],
  ])("%s -> %s", (value, expected) => {
    expect(pincodeError(value)).toBe(expected);
  });
});

describe("validateBasic", () => {
  const valid = {
    ...EMPTY_DRAFT.basic,
    propertyName: "Sunrise",
    contactNumber: "9876543210",
    addressLine: "12 Main",
    city: "Chennai",
    state: "TN",
    pincode: "600001",
    propertyType: "PG",
  };

  it("passes with valid data", () => {
    expect(validateBasic(valid)).toEqual({});
  });

  it("flags required fields", () => {
    const errors = validateBasic(clone(EMPTY_DRAFT.basic));
    expect(errors).toMatchObject({
      propertyName: "Please Enter Property Name",
      contactNumber: "Please Enter Mobile No",
      addressLine: "Please Enter Address",
      city: "Please Enter City",
      state: "Please Select State",
      pincode: "Please Enter Pincode",
    });
  });

  it("validates mobile and optional email", () => {
    expect(validateBasic({ ...valid, contactNumber: "0123456789" }).contactNumber).toBe(
      "Please Enter Valid Mobile No",
    );
    expect(validateBasic({ ...valid, email: "bad" }).email).toBe("Please Enter Valid Email Id");
    expect(validateBasic({ ...valid, email: "a@b.com" }).email).toBeUndefined();
  });
});

describe("validateTax", () => {
  it("requires a tax type", () => {
    expect(validateTax({ taxType: "" })).toEqual({
      taxType: "Please choose whether this property collects tax",
    });
  });
  it("needs nothing more for NONE", () => {
    expect(validateTax({ taxType: "NONE" })).toEqual({});
  });
  it("validates GST fields", () => {
    const base = { taxType: "GST", gstin: "", legalBusinessName: "", taxPercent: "", principalPlace: "" };
    expect(validateTax(base)).toEqual({
      gstin: "Please Enter GSTIN",
      legalBusinessName: "Please Enter Legal Business Name",
      principalPlace: "Please Enter Principal Place of Business",
    });
    expect(validateTax({ ...base, gstin: "123" }).gstin).toBe("GSTIN must be 15 characters");
    expect(validateTax({ ...base, gstin: "abcdefghijklmno" }).gstin).toBe("Please Enter a valid GSTIN");
    expect(validateTax({ ...base, gstin: "29ABCDE1234F1Z5", taxPercent: "30" }).taxPercent).toBe(
      "Enter a tax percent between 0 and 28",
    );
    expect(
      validateTax({
        taxType: "GST",
        gstin: "29ABCDE1234F1Z5",
        legalBusinessName: "X",
        taxPercent: "18",
        principalPlace: "Y",
      }),
    ).toEqual({});
  });
});

describe("validateMedia", () => {
  it("blocks while processing or on errors", () => {
    expect(validateMedia([{ status: "processing" }]).images).toMatch(/finished processing/);
    expect(validateMedia([{ status: "error" }]).images).toMatch(/could not be added/);
  });
  it("accepts ready or no images (minimum is 0)", () => {
    expect(validateMedia([{ status: "ready" }])).toEqual({});
    expect(validateMedia([])).toEqual({});
  });
});

describe("validateServices", () => {
  const base = clone(EMPTY_DRAFT.services);
  it("passes for the empty draft", () => {
    expect(validateServices(base)).toEqual({});
  });
  it("requires both times of a pair and different values", () => {
    expect(validateServices({ ...base, visitingFrom: "06:00" }).visitingHours).toBe("Select both From and To");
    expect(validateServices({ ...base, gateFrom: "06:00", gateTo: "06:00" }).gateHours).toBe(
      "From and To cannot be the same time",
    );
  });
  it("ignores visiting hours when no guests are allowed", () => {
    expect(
      validateServices({ ...base, guestPolicy: "NO_GUESTS", visitingFrom: "06:00" }).visitingHours,
    ).toBeUndefined();
  });
  it("requires a cleaning frequency when enabled", () => {
    expect(validateServices({ ...base, roomCleaning: { enabled: true, frequency: "" } }).roomCleaning).toBe(
      "Select how often rooms are cleaned",
    );
  });
});

describe("image helpers", () => {
  it("formatBytes", () => {
    expect(formatBytes(undefined)).toBe("");
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(2048)).toBe("2 KB");
    expect(formatBytes(5 * 1024 * 1024)).toBe("5.0 MB");
  });
  it("imageFileError", () => {
    expect(imageFileError(null)).toBe("No file selected");
    expect(imageFileError({ type: "image/gif", size: 1 })).toBe("Only JPG or PNG images are allowed");
    expect(imageFileError({ type: "image/png", size: 11 * 1024 * 1024 })).toMatch(/max 10 MB/);
    expect(imageFileError({ type: "image/jpeg", size: 1024 })).toBe("");
  });
});

describe("payload builders", () => {
  it("resolveAudience", () => {
    expect(resolveAudience({ audience: "" })).toBeNull();
    expect(resolveAudience({ propertyType: "PG", audience: "MENS" })).toBe("MENS");
    expect(resolveAudience({ propertyType: "FLAT", audience: "CUSTOM", flatBhk: " 6 " })).toBe("6BHK");
    expect(resolveAudience({ propertyType: "FLAT", audience: "CUSTOM", flatBhk: "" })).toBeNull();
  });

  it("buildCreateHostelPayload trims and converts", () => {
    const draft = clone(EMPTY_DRAFT);
    Object.assign(draft.basic, {
      propertyName: " Sun ",
      contactNumber: " 9876543210 ",
      pincode: "600001",
      city: " Chennai ",
      state: "TN",
      email: " a@b.com ",
      addressLine: " 1 St ",
      landmark: " Park ",
    });
    const payload = buildCreateHostelPayload(draft, { logoFile: "L", imageFiles: ["a", null, "b"] });
    expect(payload.mainImage).toBe("L");
    expect(payload.additionalImages).toEqual(["a", "b"]);
    expect(payload.payloads).toEqual({
      hostelName: "Sun",
      mobile: "9876543210",
      pincode: 600001,
      city: "Chennai",
      state: "TN",
      emailId: "a@b.com",
      houseNo: "",
      street: "1 St",
      landmark: "Park",
    });
    expect(buildCreateHostelPayload(draft, {}).mainImage).toBeNull();
  });

  it("buildProfilePayload", () => {
    const draft = clone(EMPTY_DRAFT);
    draft.createdHostelId = "h9";
    draft.basic.propertyType = "PG";
    draft.basic.audience = "MENS";
    expect(buildProfilePayload(draft)).toEqual({ hostelId: "h9", propertyType: "PG", audience: "MENS" });
  });

  it("buildTaxPayload", () => {
    const draft = clone(EMPTY_DRAFT);
    draft.createdHostelId = "h9";
    expect(buildTaxPayload(draft)).toEqual({ hostelId: "h9", taxType: "NONE" });
    Object.assign(draft.tax, {
      taxType: "GST",
      gstin: " G ",
      legalBusinessName: " L ",
      tradeName: "",
      taxPercent: "18",
      principalPlace: " P ",
      sameAsPropertyAddress: true,
    });
    expect(buildTaxPayload(draft)).toEqual({
      hostelId: "h9",
      taxType: "GST",
      gstin: "G",
      legalBusinessName: "L",
      tradeName: null,
      taxPercent: 18,
      principalPlaceOfBusiness: "P",
      sameAsPropertyAddress: true,
    });
  });

  it("buildServicesPayload", () => {
    const draft = clone(EMPTY_DRAFT);
    draft.createdHostelId = "h9";
    Object.assign(draft.services, {
      guestPolicy: "NO_GUESTS",
      visitingFrom: "06:00",
      visitingTo: "08:00",
      gateFrom: "22:00",
      gateTo: "23:00",
      wifi: true,
      roomCleaning: { enabled: true, frequency: "DAILY" },
    });
    const p = buildServicesPayload(draft);
    expect(p.hostelId).toBe("h9");
    expect(p.rules.visitingHours).toBeNull();
    expect(p.rules.gateHours).toEqual({ from: "22:00", to: "23:00" });
    expect(p.rules.noticePeriod).toBeNull();
    expect(p.services.roomCleaning).toEqual({ enabled: true, frequency: "DAILY" });
    expect(p.services.food).toEqual({ enabled: false });
    expect(p.services.wifi).toBe(true);
    expect(p.services.parking).toBe(false);
  });

  it("formatPropertyAddress skips blanks", () => {
    expect(
      formatPropertyAddress({ addressLine: "1 St", landmark: "", city: "Chennai", state: "TN", pincode: "600001" }),
    ).toBe("1 St, Chennai, TN, 600001");
  });
});

describe("draft persistence", () => {
  beforeEach(() => sessionStorage.clear());

  it("loads defaults when nothing is stored", () => {
    expect(loadDraft()).toEqual(EMPTY_DRAFT);
  });

  it("round-trips and merges with defaults", () => {
    saveDraft({ basic: { propertyName: "X" }, services: { roomCleaning: { enabled: true } } });
    const draft = loadDraft();
    expect(draft.basic.propertyName).toBe("X");
    expect(draft.basic.city).toBe("");
    expect(draft.services.roomCleaning).toEqual({ enabled: true, frequency: "" });
  });

  it("falls back on corrupt data", () => {
    sessionStorage.setItem("smartstay.onboarding.draft.v1", "{not json");
    expect(loadDraft()).toEqual(EMPTY_DRAFT);
  });

  it("clearDraft removes draft and last step", () => {
    saveDraft({ basic: { propertyName: "X" } });
    saveLastStep(1);
    clearDraft();
    expect(loadDraft()).toEqual(EMPTY_DRAFT);
    expect(loadLastStep()).toBe(0);
  });

  it("loadLastStep validates the stored index", () => {
    saveLastStep(STEPS.length - 1);
    expect(loadLastStep()).toBe(STEPS.length - 1);
    saveLastStep(STEPS.length);
    expect(loadLastStep()).toBe(0);
    sessionStorage.setItem("smartstay.onboarding.step.v1", "abc");
    expect(loadLastStep()).toBe(0);
  });
});
