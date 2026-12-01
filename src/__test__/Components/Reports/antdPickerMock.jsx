/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import dayjs from "dayjs";

// antd date pickers replaced by a read-only input plus buttons that drive onChange.
// The input also exposes what `disabledDate` answers for a few dates, as data attributes.
// Use as: vi.mock("antd", async () => (await import("./antdPickerMock")).default)
//
// RangePicker: input value "YYYY-MM-DD|YYYY-MM-DD"; buttons "pick-range" (2025-01-01..2025-01-31)
//   and "clear-range" (null).
// MonthPicker: input value "YYYY-MM"; buttons "pick-<testid>" (2025-05) and "clear-<testid>" (null).
const RangePicker = ({ value, onChange, disabledDate, ...rest }) => (
  <div>
    <input
      data-testid={rest["data-testid"]}
      readOnly
      value={value ? `${value[0].format("YYYY-MM-DD")}|${value[1].format("YYYY-MM-DD")}` : ""}
      data-future-disabled={String(Boolean(disabledDate?.(dayjs().add(2, "day"))))}
      data-past-disabled={String(Boolean(disabledDate?.(dayjs("2000-01-01"))))}
      data-start-disabled={String(
        Boolean(disabledDate?.(value ? value[0] : dayjs("2000-01-01"))),
      )}
    />
    <button
      type="button"
      data-testid="pick-range"
      onClick={() => onChange([dayjs("2025-01-01"), dayjs("2025-01-31")])}
    >
      pick
    </button>
    <button type="button" data-testid="clear-range" onClick={() => onChange(null)}>
      clear
    </button>
  </div>
);

const MonthPicker = ({ value, onChange, ...rest }) => {
  const tid = rest["data-testid"];
  return (
    <div>
      <input data-testid={tid} readOnly value={value ? value.format("YYYY-MM") : ""} />
      <button type="button" data-testid={`pick-${tid}`} onClick={() => onChange(dayjs("2025-05-10"))}>
        pick
      </button>
      <button type="button" data-testid={`clear-${tid}`} onClick={() => onChange(null)}>
        clear
      </button>
    </div>
  );
};

export default { DatePicker: { RangePicker, MonthPicker } };
