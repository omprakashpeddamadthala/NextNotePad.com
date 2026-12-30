import { test } from "node:test";
import assert from "node:assert/strict";
import { orderGroups, rank } from "./rank";

const files = (names: string[], query: string) => rank(names, query, (name) => [name]);

test("the best match comes first and skipped letters still match", () => {
  assert.equal(files(["notes.md", "README.md"], "rdme")[0].item, "README.md");
  assert.equal(files(["old deploy.md", "deploy.md"], "deploy")[0].item, "deploy.md");
  assert.deepEqual(files(["a.md"], "zzz"), []);
});

test("the group with the best match is first, and weak matches are left out", () => {
  const groups = orderGroups([
    { heading: "Files", results: [{ item: "weak", score: 0.02 }], max: 5 },
    { heading: "Snippets", results: [{ item: "ok", score: 0.4 }], max: 5 },
    { heading: "Commands", results: [{ item: "best", score: 0.9 }, { item: "second", score: 0.5 }, { item: "weak", score: 0.01 }], max: 5 },
  ]);
  assert.deepEqual(groups, [
    { heading: "Commands", items: ["best", "second"] },
    { heading: "Snippets", items: ["ok"] },
  ]);
});

test("a weak match is shown when there is nothing better", () => {
  assert.deepEqual(orderGroups([{ heading: "Files", results: files(["my release notes.md"], "mrn"), max: 1 }])[0].items, ["my release notes.md"]);
  assert.deepEqual(orderGroups([]), []);
});
