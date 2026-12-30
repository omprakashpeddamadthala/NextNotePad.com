import { test } from "node:test";
import assert from "node:assert/strict";
import { searchCommands } from "./paletteCommands";

test("a tool's name and its search words put that tool first", () => {
  assert.equal(searchCommands("cron")[0].id, "devtool-cron-helper");
  assert.equal(searchCommands("epoch")[0].id, "devtool-timestamp-converter");
  assert.equal(searchCommands("guid")[0].id, "devtool-uuid-nanoid-generator");
  assert.equal(searchCommands("2fa")[0].id, "devtool-totp-generator");
});

test("text that matches nothing gives an empty list", () => {
  assert.deepEqual(searchCommands("zzqqxx"), []);
});
