// What the Work with me form shares between the browser and the server.

export const CONTACT_KINDS = {
  job: "A job",
  freelance: "Freelance work",
  collaboration: "A collaboration",
  other: "Something else",
} as const;

export type ContactValues = { name: string; email: string; kind: string; body: string };

export type ContactState =
  | { status: "idle" }
  | { status: "sent" }
  | { status: "error"; message: string; values: ContactValues };
