/** Checks and formats a contact form request. Kept free of Worker APIs so it can be tested on its own. */
const PROJECTS = ["Kitchen remodel", "Bath remodel", "Custom storage", "Whole-home remodel", "Home addition", "Outdoor living", "Custom home", "Something else"];
const TIMINGS = ["Within 3 months", "3 to 6 months", "6 months or more", "Just exploring"];

export type Parsed =
  | { kind: "spam" }
  | { kind: "invalid"; message: string }
  | { kind: "ok"; subject: string; text: string; replyTo?: string };

export function parseInquiry(form: URLSearchParams): Parsed {
  // One line per field, so nothing typed into the form can add email headers or fake lines.
  const line = (name: string, max: number) => (form.get(name) ?? "").replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, " ").trim().slice(0, max);
  if (line("company_site", 200)) return { kind: "spam" };

  const project = line("project", 60);
  const zip = line("zip", 10);
  const timing = line("timing", 40);
  const budget = line("budget", 40);
  const first = line("first_name", 80);
  const last = line("last_name", 80);
  const phone = line("phone", 40);
  const email = line("email", 200);
  const notes = (form.get("notes") ?? "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, " ").trim().slice(0, 4000);

  if (!PROJECTS.includes(project)) return { kind: "invalid", message: "Choose what you are planning." };
  if (!/^\d{5}$/.test(zip)) return { kind: "invalid", message: "Enter the 5-digit ZIP code of the project." };
  if (!TIMINGS.includes(timing)) return { kind: "invalid", message: "Choose when you would like to start." };
  if (!first) return { kind: "invalid", message: "Enter your first name." };
  if (phone.replace(/\D/g, "").length < 10) return { kind: "invalid", message: "Enter a phone number with area code so we can call you back." };
  if (email && !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(email)) return { kind: "invalid", message: "Check your email address, or leave it blank." };

  const name = [first, last].filter(Boolean).join(" ");
  return {
    kind: "ok",
    subject: `New website request: ${project}, ${zip}`,
    replyTo: email || undefined,
    text: [
      "New request from the C & J website",
      "",
      `Name: ${name}`,
      `Phone: ${phone}`,
      `Email: ${email || "Not given"}`,
      `Project: ${project}`,
      `ZIP code: ${zip}`,
      `Ideal start: ${timing}`,
      `Budget: ${budget || "Not sure yet"}`,
      "",
      "Notes:",
      notes || "None",
    ].join("\n"),
  };
}
