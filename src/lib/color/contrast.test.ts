import assert from "node:assert/strict";
import { test } from "node:test";
import { THEME_MODULES } from "@/lib/monaco/themes";
import { contrastRatio, ensureContrast, MIN_TEXT_CONTRAST } from "./contrast";
import { themeFrameColor, themeTextColors } from "./themeTextColors";

test("contrastRatio matches the WCAG reference values", () => {
  assert.equal(contrastRatio("#ffffff", "#000000"), 21);
  assert.equal(contrastRatio("#3574f0", "#3574f0"), 1);
});

test("ensureContrast leaves a readable colour alone", () => {
  assert.equal(ensureContrast("#1e1f22", ["#ffffff"]), "#1e1f22");
});

test("ensureContrast rejects colours it cannot read", () => {
  assert.throws(() => ensureContrast("red", ["#ffffff"]), /#rrggbb/);
});

for (const [id, { chrome }] of Object.entries(THEME_MODULES)) {
  test(`${id}: frame text is readable on every surface`, () => {
    const colors = themeTextColors(chrome);
    const surfaces = [
      chrome.background,
      chrome.panel,
      chrome.toolbarBackground,
      themeFrameColor(chrome),
    ];

    for (const text of [colors.foreground, colors.muted, colors.accentText]) {
      for (const surface of surfaces) {
        assert.ok(contrastRatio(text, surface) >= MIN_TEXT_CONTRAST);
      }
    }
    assert.ok(
      contrastRatio(colors.accentSolid, chrome.accentForeground) >=
        MIN_TEXT_CONTRAST,
    );
  });
}
