import { test } from "node:test";
import assert from "node:assert/strict";
import { detectLanguage, detectPaste, detectSecret, type PasteKind } from "./detect";

const JWT =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0In0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U";

test("recognizes each kind", () => {
  const cases: [string, PasteKind][] = [
    ['{"a":1}', "json"],
    ['  [{"id":1}]\n', "json"],
    ["[200, 201, 404]", "json"],
    [JWT, "jwt"],
    ["curl -X POST https://api.example.com", "curl"],
    ["$ curl https://example.com", "curl"],
    ["1735689600", "timestamp"],
    ["1735689600000", "timestamp"],
    ["*/15 9-18 * * 1-5", "cron"],
    ["SELECT id FROM users", "sql"],
    ["select * from users where id = 1;", "sql"],
    ["insert into t (a) values (1)", "sql"],
    ["UPDATE users SET name = 'x'", "sql"],
    ["TmV4dE5vdGVQYWQgcm9ja3M=", "base64"],
  ];
  for (const [text, kind] of cases) assert.equal(detectPaste(text), kind, text);
});

test("stays quiet on ordinary text", () => {
  const quiet = [
    "",
    "Hello there",
    "[1]",
    "{}",
    "{ not json }",
    "Select a file from the list",
    "select one, two or three from the menu",
    "Update the set of rules",
    "Delete from here onwards",
    "With that as (roughly) the plan",
    "curling is a sport",
    "9876543210",
    "2125551234",
    "1 2 3 4 5",
    "* a list item of five",
    "internationalization",
    "https://example.com/path",
    "d41d8cd98f00b204e9800998ecf8427e",
    "TheQuickBrownFox",
    "a".repeat(1_000_001),
  ];
  for (const text of quiet) assert.equal(detectPaste(text), null, text.slice(0, 40));
});

// Built from parts so secret scanners don't mistake these for real keys.
test("spots known secret formats and nothing else", () => {
  const fake = "A1b2C3d4E5".repeat(4);
  const secrets: [string, string][] = [
    [`-----BEGIN RSA ${"PRIVATE"} KEY-----`, "a private key"],
    [`-----BEGIN ${"PRIVATE"} KEY-----`, "a private key"],
    [`key = ${"AKIA"}${"ABCDEFGH12345678"}`, "an AWS access key"],
    [`${"ghp"}_${fake}`, "a GitHub token"],
    [`${"AIza"}${fake.slice(0, 35)}`, "a Google API key"],
    [`${"xoxb"}-1234567890-abcdef`, "a Slack token"],
    [`${"sk"}_live_${fake}`, "a Stripe key"],
  ];
  for (const [text, label] of secrets) assert.equal(detectSecret(text), label);
  for (const text of ["-----BEGIN PUBLIC KEY-----", `${"sk"}_test_${fake}`, "AKIA is a prefix", JWT]) {
    assert.equal(detectSecret(text), null, text);
  }
});

test("recognizes SQL, YAML and shell in a note without an extension", () => {
  assert.equal(detectLanguage("-- users\nSELECT id FROM users;"), "sql");
  assert.equal(detectLanguage("# app\nservices:\n  web:\n    image: nginx\n    ports:\n      - 80:80"), "yaml");
  assert.equal(detectLanguage("---\nname: x\nport: 3000"), "yaml");
  assert.equal(detectLanguage("#!/bin/bash\necho hi"), "shell");
  assert.equal(detectLanguage("# deploy\ngit pull\nnpm ci && npm run build"), "shell");
  assert.equal(detectLanguage("kubectl get pods \\\n  -n staging"), "shell");
});

test("recognizes ticket and pull request addresses, but no other link", () => {
  assert.equal(detectPaste("https://github.com/acme/app/pull/12"), "link");
  assert.equal(detectPaste("https://example.com/page"), null);
});

test("ordinary notes get no language suggestion", () => {
  for (const text of [
    "",
    "Note: call Sam\nTodo: buy milk",
    "make dinner\nfind keys",
    "select a file from the list",
    "- milk\n- eggs",
    "Meeting notes\n\nservices:\n  - web",
    "git is a version control tool.\nIt was made in 2005.",
  ]) {
    assert.equal(detectLanguage(text), null, text);
  }
});
