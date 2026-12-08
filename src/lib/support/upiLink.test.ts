import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildTelegramUrl,
  buildUpiPaymentUrl,
  normalizeUpiAmount,
} from "./upiLink";
import {
  addSupportUpiSchema,
  normalizeTelegramHandle,
  updateSupportContactSchema,
} from "../validation/supportSchemas";

test("normalizeUpiAmount accepts valid amounts and rejects invalid ones", () => {
  assert.equal(normalizeUpiAmount("100"), "100");
  assert.equal(normalizeUpiAmount("99.5"), "99.50");
  assert.equal(normalizeUpiAmount("199.99"), "199.99");
  assert.equal(normalizeUpiAmount(""), null);
  assert.equal(normalizeUpiAmount("0"), null);
  assert.equal(normalizeUpiAmount("-10"), null);
  assert.equal(normalizeUpiAmount("10.123"), null);
  assert.equal(normalizeUpiAmount("abc"), null);
  assert.equal(normalizeUpiAmount("200000"), null);
});

test("buildUpiPaymentUrl builds standard upi://pay link with optional amount", () => {
  const withAmount = buildUpiPaymentUrl({
    upiId: "9848149507@upi",
    payeeName: "NextNotePad Developer",
    amount: "150",
  });
  const parsedWithAmount = new URL(withAmount);
  assert.equal(parsedWithAmount.protocol, "upi:");
  assert.equal(parsedWithAmount.searchParams.get("pa"), "9848149507@upi");
  assert.equal(parsedWithAmount.searchParams.get("am"), "150");
  assert.equal(parsedWithAmount.searchParams.get("cu"), "INR");

  const openAmount = buildUpiPaymentUrl({
    upiId: "9848149507@upi",
    amount: "",
  });
  const parsedOpen = new URL(openAmount);
  assert.equal(parsedOpen.searchParams.get("pa"), "9848149507@upi");
  assert.equal(parsedOpen.searchParams.get("am"), null);
});

test("buildTelegramUrl and normalizeTelegramHandle format @nextnotepad", () => {
  assert.equal(normalizeTelegramHandle("nextnotepad"), "@nextnotepad");
  assert.equal(normalizeTelegramHandle("@nextnotepad"), "@nextnotepad");
  assert.equal(normalizeTelegramHandle("  "), null);
  assert.equal(buildTelegramUrl("@nextnotepad"), "https://t.me/nextnotepad");
});

test("support Zod schemas validate UPI IDs and Telegram usernames", () => {
  assert.equal(
    addSupportUpiSchema.safeParse({ upiId: "9848149507@upi" }).success,
    true,
  );
  assert.equal(
    addSupportUpiSchema.safeParse({ upiId: "not-a-upi" }).success,
    false,
  );
  assert.equal(
    updateSupportContactSchema.safeParse({ telegram: "@nextnotepad" }).success,
    true,
  );
  assert.equal(
    updateSupportContactSchema.safeParse({ telegram: "bad handle!" }).success,
    false,
  );
});
