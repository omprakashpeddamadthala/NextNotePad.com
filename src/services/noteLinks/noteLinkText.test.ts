import { test } from "node:test";
import assert from "node:assert/strict";
import type { NodeMap } from "@/lib/utils/treeUtils";
import { findNoteLinks, findTags, resolveNoteLink } from "./noteLinkText";

test("finds links between notes, also with other words", () => {
  const found = findNoteLinks("See [[Deploy plan]] and [[ops/restart.md|how to restart]].");
  assert.deepEqual(found.map(({ target, label }) => [target, label]), [
    ["Deploy plan", "Deploy plan"],
    ["ops/restart.md", "how to restart"],
  ]);
  assert.equal(found[0].start, 4);
  for (const text of ["[[ -f x ]]", "[[]]", "[one]", "[[a\nb]]"]) assert.deepEqual(findNoteLinks(text), [], text);
});

test("finds tags but not colors, numbers, headings or addresses", () => {
  assert.deepEqual(findTags("#deploy and #ops/db, #to-do").map((t) => t.target), ["deploy", "ops/db", "to-do"]);
  for (const text of ["#fff", "#1E1F22", "#abcdef", "#12", "# Heading", "## x", "a#b", "https://x.com/#top", "&#x27;"]) {
    assert.deepEqual(findTags(text), [], text);
  }
});

function file(id: string, path: string, parentId: string | null, extra = {}) {
  return { id, type: "file", name: path.split("/").at(-1), path, parentId, deleted: false, ...extra };
}
const nodes = {
  f1: { id: "f1", type: "folder", name: "ops", path: "/ops", parentId: null, deleted: false },
  a: file("a", "/restart.md", null),
  b: file("b", "/ops/restart.md", "f1"),
  c: file("c", "/ops/plan.txt", "f1"),
  d: file("d", "/old.md", null, { deleted: true }),
} as unknown as NodeMap;

test("a link means the note in the same folder first, then any other", () => {
  assert.equal(resolveNoteLink(nodes, "Restart", "c")?.id, "b");
  assert.equal(resolveNoteLink(nodes, "restart.md", null)?.id, "a");
  assert.equal(resolveNoteLink(nodes, "ops/restart", "a")?.id, "b");
  assert.equal(resolveNoteLink(nodes, "plan", "a")?.id, "c");
  assert.equal(resolveNoteLink(nodes, "old", null), undefined);
});
