import { test } from "node:test";
import assert from "node:assert/strict";
import { fillSnippet, formatSnippet, matchesSnippet, parseSnippet, snippetFields } from "./snippetText";

test("the tags line is optional and never part of the snippet", () => {
  assert.deepEqual(parseSnippet("tags: deploy, ssh\nssh {{host}}"), { tags: ["deploy", "ssh"], body: "ssh {{host}}" });
  assert.deepEqual(parseSnippet("Tags: one\r\ntext"), { tags: ["one"], body: "text" });
  assert.deepEqual(parseSnippet("ls -la"), { tags: [], body: "ls -la" });
  // YAML that happens to start with a tags key
  for (const yaml of ["tags:\n  - a", "tags: [a, b]\nname: x"]) assert.equal(parseSnippet(yaml).body, yaml);
});

test("saving and reading a snippet gives the same text back", () => {
  const saved = formatSnippet("line 1\n  line 2\n", " deploy ,, a:b ");
  assert.deepEqual(parseSnippet(saved), { tags: ["deploy", "ab"], body: "line 1\n  line 2\n" });
  assert.equal(formatSnippet("x", "  "), "x");
});

test("asks once per field and fills only what was given", () => {
  const body = "ssh {{user}}@{{ host }} # {{host}} {{date}} ${{ secrets.KEY }}";
  assert.deepEqual(snippetFields(body), ["user", "host"]);
  const now = new Date(2026, 11, 29, 9, 5);
  assert.equal(
    fillSnippet(body, { host: "$1.example.com", user: "" }, now),
    "ssh {{user}}@$1.example.com # $1.example.com 2026-12-29 ${{ secrets.KEY }}",
  );
  assert.equal(fillSnippet("{{note}}", { note: "{{date}}" }, now), "{{date}}");
});

test("search looks at name, tags and text", () => {
  const snippet = { id: "1", name: "Restart server", tags: ["ops"], body: "systemctl restart app" };
  assert.ok(matchesSnippet(snippet, "OPS systemctl"));
  assert.ok(matchesSnippet(snippet, ""));
  assert.ok(!matchesSnippet(snippet, "ops docker"));
});
