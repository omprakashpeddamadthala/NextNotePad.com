import { test } from "node:test";
import assert from "node:assert/strict";
import { searchCommands } from "./paletteCommands";

test("a tool's name and its search words put that tool first", () => {
  assert.equal(searchCommands("cron")[0].item.id, "devtool-cron-helper");
  assert.equal(searchCommands("epoch")[0].item.id, "devtool-timestamp-converter");
  assert.equal(searchCommands("guid")[0].item.id, "devtool-uuid-nanoid-generator");
  assert.equal(searchCommands("2fa")[0].item.id, "devtool-totp-generator");
  assert.equal(searchCommands("base32")[0].item.id, "devtool-encode-decode-Base32");
  assert.equal(searchCommands("jsonpath")[0].item.id, "devtool-json-formatter-JSONPath");
  assert.equal(searchCommands("mime")[0].item.id, "devtool-http-reference");
});

test("capital letters do not change the order", () => {
  assert.equal(searchCommands("settings")[0].item.id, "view.openSettings");
  assert.match(searchCommands("json workbench")[0].item.id, /^devtool-json-formatter/);
});

test("text that matches nothing gives an empty list", () => {
  assert.deepEqual(searchCommands("zzqqxx"), []);
});
