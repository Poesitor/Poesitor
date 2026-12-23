import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/db";
import { contactMessages } from "@/db/schema";
import { createTestDb, resetTestDb } from "@/test/db";
import { screenAndNotify, SITE_LIMIT, submitContact, VISITOR_LIMIT } from "./contact";
import { type ModerationChecks, moderate } from "./moderation";
import { hitRateLimit } from "./rate-limit";

let db: Db;
let close: () => Promise<void>;

beforeAll(async () => {
  ({ db, close } = await createTestDb());
});
afterAll(() => close());
beforeEach(() => resetTestDb(db));

const now = new Date("2027-01-10T12:00:00Z");
const message = {
  name: "Ada",
  email: "ada@example.com",
  kind: "freelance",
  body: "I'd like you to build a small site for my studio.",
  honeypot: "",
};

const checks = (overrides: Partial<ModerationChecks> = {}): ModerationChecks => ({
  flag: async () => ({ flagged: false, categories: [] }),
  classify: async () => ({ verdict: "genuine", reason: "A real enquiry." }),
  model: () => "test-model",
  ...overrides,
});

describe("rate limits", () => {
  it("allows up to the limit in a window, then refuses until the next window", async () => {
    const rule = { limit: 2, windowMs: 60_000 };
    expect((await hitRateLimit(db, "k", rule, now)).allowed).toBe(true);
    expect((await hitRateLimit(db, "k", rule, now)).allowed).toBe(true);
    expect((await hitRateLimit(db, "k", rule, now)).allowed).toBe(false);
    expect((await hitRateLimit(db, "other", rule, now)).allowed).toBe(true);
    expect((await hitRateLimit(db, "k", rule, new Date(now.getTime() + 60_000))).allowed).toBe(true);
  });
});

describe("submitContact", () => {
  it("stores a valid message", async () => {
    const result = await submitContact(db, message, "visitor", now);
    expect(result.ok).toBe(true);
    const rows = await db.select().from(contactMessages);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ name: "Ada", kind: "freelance", status: "new", verdict: "unchecked" });
  });

  it("pretends to accept a bot's message but stores nothing", async () => {
    const result = await submitContact(db, { ...message, honeypot: "https://spam.example" }, "visitor", now);
    expect(result).toEqual({ ok: true, id: null });
    expect(await db.select().from(contactMessages)).toHaveLength(0);
  });

  it("explains what's wrong with an invalid message", async () => {
    const short = await submitContact(db, { ...message, body: "hi" }, "visitor", now);
    expect(short).toEqual({ ok: false, message: expect.stringMatching(/at least 20/) });
    const badEmail = await submitContact(db, { ...message, email: "nope" }, "visitor", now);
    expect(badEmail).toEqual({ ok: false, message: expect.stringMatching(/email/) });
    const badKind = await submitContact(db, { ...message, kind: "lunch" }, "visitor", now);
    expect(badKind.ok).toBe(false);
  });

  it("limits each visitor, and everyone together", async () => {
    for (let i = 0; i < VISITOR_LIMIT.limit; i++) {
      expect((await submitContact(db, message, "busy", now)).ok).toBe(true);
    }
    expect(await submitContact(db, message, "busy", now)).toEqual({ ok: false, message: expect.stringMatching(/hour/) });

    for (let i = VISITOR_LIMIT.limit; i < SITE_LIMIT.limit; i++) {
      await submitContact(db, message, `visitor-${i}`, now);
    }
    expect(await submitContact(db, message, "new-visitor", now)).toEqual({
      ok: false,
      message: expect.stringMatching(/tomorrow/),
    });
  });
});

describe("moderate", () => {
  it("marks flagged content abusive without asking the classifier", async () => {
    const classify = vi.fn();
    const result = await moderate("text", checks({ flag: async () => ({ flagged: true, categories: ["harassment"] }), classify }));
    expect(result.verdict).toBe("abusive");
    expect(result.reason).toMatch(/harassment/);
    expect(classify).not.toHaveBeenCalled();
  });

  it("passes on the classifier's verdict", async () => {
    const result = await moderate("text", checks({ classify: async () => ({ verdict: "spam", reason: "SEO pitch." }) }));
    expect(result).toEqual({ verdict: "spam", reason: "SEO pitch.", model: "test-model" });
  });

  it("fails closed: any error leaves the message unchecked, never dropped", async () => {
    const down = await moderate("text", checks({ flag: async () => Promise.reject(new Error("timeout")) }));
    expect(down).toMatchObject({ verdict: "unchecked", reason: expect.stringMatching(/timeout/) });
    const nonsense = await moderate("text", checks({ classify: async () => ({ verdict: "maybe" }) as never }));
    expect(nonsense.verdict).toBe("unchecked");
  });
});

describe("screenAndNotify", () => {
  async function stored() {
    const result = await submitContact(db, message, "visitor", now);
    if (!result.ok || result.id === null) throw new Error("not stored");
    return result.id;
  }

  it("records the verdict and emails genuine messages", async () => {
    const id = await stored();
    const notify = vi.fn(async () => {});
    await screenAndNotify(db, id, checks(), notify);
    const [row] = await db.select().from(contactMessages);
    expect(row).toMatchObject({ verdict: "genuine", verdictModel: "test-model" });
    expect(notify).toHaveBeenCalledWith(expect.objectContaining({ id, verdict: "genuine" }));
  });

  it("still emails when screening fails, so nothing is missed", async () => {
    const id = await stored();
    const notify = vi.fn(async () => {});
    await screenAndNotify(db, id, checks({ flag: async () => Promise.reject(new Error("no key")) }), notify);
    expect(notify).toHaveBeenCalledWith(expect.objectContaining({ verdict: "unchecked" }));
  });

  it("doesn't email spam or abuse, but keeps it", async () => {
    const id = await stored();
    const notify = vi.fn(async () => {});
    await screenAndNotify(db, id, checks({ classify: async () => ({ verdict: "spam", reason: "Backlinks." }) }), notify);
    expect(notify).not.toHaveBeenCalled();
    const [row] = await db.select().from(contactMessages);
    expect(row.verdict).toBe("spam");
  });

  it("survives a failed email", async () => {
    const id = await stored();
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(
      screenAndNotify(db, id, checks(), async () => Promise.reject(new Error("Resend down"))),
    ).resolves.toBeUndefined();
    expect(errors).toHaveBeenCalled();
    errors.mockRestore();
  });
});
