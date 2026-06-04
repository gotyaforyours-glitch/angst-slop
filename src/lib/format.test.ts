import { describe, expect, it } from "vitest";
import {
  formatExactTimestamp,
  formatDateTimeLocalInput,
  formatScheduledDateTime,
} from "./format";

describe("format helpers", () => {
  it("formats scheduled timestamps with exact time and timezone", () => {
    const iso = "2026-06-06T10:00:00.000Z";

    expect(formatScheduledDateTime(iso, "UTC")).toBe("6 Jun 2026, 10:00 UTC");
    expect(formatScheduledDateTime(iso, "Asia/Bangkok")).toBe(
      "6 Jun 2026, 17:00 GMT+7",
    );
  });

  it("prefills datetime-local values in the local offset", () => {
    const iso = "2026-06-06T10:00:00.000Z";

    expect(formatDateTimeLocalInput(iso, 0)).toBe("2026-06-06T10:00");
    expect(formatDateTimeLocalInput(iso, -420)).toBe("2026-06-06T17:00");
  });

  it("formats public comment timestamps to the second", () => {
    const iso = "2026-06-04T09:12:13.000Z";

    expect(formatExactTimestamp(iso, "UTC")).toBe("4 Jun 2026, 09:12:13 UTC");
  });
});
