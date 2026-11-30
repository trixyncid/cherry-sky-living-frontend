/**
 * Enquiry message template (redesign/03 §4). Lines with nothing to say are
 * skipped, so a visitor who only fills in their name still sends a clean
 * message.
 */

export interface EnquiryFields {
  name: string;
  /** Property name, or "" when not chosen / "not sure yet". */
  residence: string;
  room: string;
  /** YYYY-MM */
  moveIn: string;
  /** Months: "1" | "3" | "6" | "12" | "" */
  stay: string;
  occupants: string;
  notes: string;
}

export const EMPTY_ENQUIRY: EnquiryFields = {
  name: "",
  residence: "",
  room: "",
  moveIn: "",
  stay: "",
  occupants: "",
  notes: "",
};

/** Localised pieces; each returns one line or fragment. */
export interface EnquiryCopy {
  greeting: (name: string) => string;
  greetingNoName: string;
  interested: (what: string) => string;
  roomAt: (room: string, residence: string) => string;
  moveIn: (month: string) => string;
  stay: (months: string) => string;
  guests: (n: string) => string;
  /** The one request the message ends on. */
  closing: string;
  /** "Februari 2027" for "2027-02". */
  formatMonth: (yyyyMm: string) => string;
}

/**
 * Greeting + what they want, then one "Label: value" line per detail, their
 * own note, and a closing request — blocks separated by a blank line.
 */
export function buildEnquiryMessage(
  f: EnquiryFields,
  copy: EnquiryCopy,
): string {
  const name = f.name.trim();
  const what =
    f.room && f.residence
      ? copy.roomAt(f.room, f.residence)
      : f.residence || f.room;
  const opening = [
    name ? copy.greeting(name) : copy.greetingNoName,
    what ? copy.interested(what) : "",
  ]
    .filter(Boolean)
    .join(" ");
  const details = [
    f.moveIn ? copy.moveIn(copy.formatMonth(f.moveIn)) : "",
    f.stay ? copy.stay(f.stay) : "",
    f.occupants ? copy.guests(f.occupants) : "",
  ]
    .filter(Boolean)
    .join("\n");
  return [opening, details, f.notes.trim(), copy.closing]
    .filter(Boolean)
    .join("\n\n");
}
