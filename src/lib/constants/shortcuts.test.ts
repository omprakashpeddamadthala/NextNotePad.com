import { test } from "node:test";
import assert from "node:assert/strict";
import { SHORTCUTS, findShortcut, shortcutKeys } from "./shortcuts";

test("no two actions share a key, in either set", () => {
  const all = SHORTCUTS.flatMap((s) => [s.keys, s.browserKeys ?? [], s.vsCodeKeys ?? []].flat());
  assert.equal(new Set(all).size, all.length);
});

test("every key the browser keeps has a browser-tab replacement", () => {
  const reserved = ["Ctrl+N", "Ctrl+Shift+N", "Ctrl+T", "Ctrl+W", "Ctrl+Shift+W", "Ctrl+Shift+T", "Ctrl+Tab", "Ctrl+Shift+Tab"];
  for (const s of SHORTCUTS.filter((s) => reserved.includes(s.keys))) {
    assert.ok(s.browserKeys && !reserved.includes(s.browserKeys), s.action);
  }
});

test("both sets run the same action", () => {
  assert.equal(findShortcut("Alt+N")?.action, "file.new");
  assert.equal(findShortcut("Ctrl+N")?.action, "file.new");
  assert.equal(findShortcut("Alt+]")?.action, "tabs.next");
  assert.equal(findShortcut("Ctrl+,")?.action, "view.openSettings");
  assert.equal(findShortcut("Alt+W"), undefined);
});

test("VS Code keys change only the two actions that clash", () => {
  assert.equal(shortcutKeys("edit.duplicateLine"), "Ctrl+D");
  assert.equal(shortcutKeys("edit.duplicateLine", true), "Alt+Shift+Down");
  assert.equal(shortcutKeys("edit.deleteLine", true), "Ctrl+Shift+K");
  assert.equal(shortcutKeys("file.save", true), "Ctrl+S");
});
