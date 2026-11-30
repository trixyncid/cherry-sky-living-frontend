import { describe, expect, test } from "bun:test";
import {
  buildEnquiryMessage,
  EMPTY_ENQUIRY,
  type EnquiryCopy,
} from "./enquiry-message";

const copy: EnquiryCopy = {
  greeting: (n) => `Hello Cherry Sky Living, I'm ${n}.`,
  greetingNoName: "Hello Cherry Sky Living.",
  interested: (w) => `I'm interested in ${w}.`,
  roomAt: (r, p) => `the ${r} at ${p}`,
  moveIn: (m) => `Move-in: ${m}`,
  stay: (n) => `Length of stay: ${n} months`,
  guests: (n) => `People: ${n}`,
  closing: "Is it available?",
  formatMonth: (v) => (v === "2027-02" ? "February 2027" : v),
};

describe("buildEnquiryMessage", () => {
  test("opening, one line per detail, note, closing", () => {
    expect(
      buildEnquiryMessage(
        {
          name: " Ana ",
          residence: "Sky Kost",
          room: "Deluxe",
          moveIn: "2027-02",
          stay: "6",
          occupants: "1",
          notes: "Near campus?",
        },
        copy,
      ),
    ).toBe(
      [
        "Hello Cherry Sky Living, I'm Ana. I'm interested in the Deluxe at Sky Kost.",
        "",
        "Move-in: February 2027",
        "Length of stay: 6 months",
        "People: 1",
        "",
        "Near campus?",
        "",
        "Is it available?",
      ].join("\n"),
    );
  });

  test("empty blocks are skipped", () => {
    expect(
      buildEnquiryMessage({ ...EMPTY_ENQUIRY, residence: "Cherry Kost" }, copy),
    ).toBe(
      "Hello Cherry Sky Living. I'm interested in Cherry Kost.\n\nIs it available?",
    );
  });
});
