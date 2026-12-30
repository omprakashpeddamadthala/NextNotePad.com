import { test } from "node:test";
import assert from "node:assert/strict";
import { findTickets, shortLinkLabel, ticketRuleProblem } from "./ticketLinks";

const JIRA = { prefix: "ABC", url: "https://jira.example.com/browse/{id}" };
const GITHUB = { prefix: "#", url: "https://github.com/acme/app/issues/{number}" };

test("finds tickets and builds their address", () => {
  assert.deepEqual(findTickets("Fix ABC-12, then #7.", [JIRA, GITHUB]), [
    { start: 4, end: 10, id: "ABC-12", url: "https://jira.example.com/browse/ABC-12" },
    { start: 17, end: 19, id: "#7", url: "https://github.com/acme/app/issues/7" },
  ]);
});

test("leaves addresses, longer words, colors and other projects alone", () => {
  for (const text of ["https://x.com/browse/ABC-12", "XABC-12", "ABC-12-old", "ABC-x", "DEF-12", "#123456", "a#7", "abc-12"]) {
    assert.deepEqual(findTickets(text, [JIRA, GITHUB]), [], text);
  }
});

test("rules that could not work are explained and ignored", () => {
  assert.equal(ticketRuleProblem(JIRA), null);
  assert.equal(ticketRuleProblem(GITHUB), null);
  for (const rule of [
    { prefix: "A.*", url: JIRA.url },
    { prefix: "", url: JIRA.url },
    { prefix: "ABC", url: "javascript:alert({id})" },
    { prefix: "ABC", url: "https://jira.example.com" },
  ]) {
    assert.ok(ticketRuleProblem(rule), JSON.stringify(rule));
    assert.deepEqual(findTickets("ABC-1", [rule]), []);
  }
});

test("shortens ticket and pull request addresses only", () => {
  assert.equal(shortLinkLabel("https://github.com/acme/app/pull/12/files"), "acme/app#12");
  assert.equal(shortLinkLabel("https://gitlab.com/acme/web/app/-/merge_requests/9"), "acme/web/app!9");
  assert.equal(shortLinkLabel("https://acme.atlassian.net/browse/ABC-123"), "ABC-123");
  assert.equal(shortLinkLabel("https://acme.atlassian.net/jira/board?selectedIssue=ABC-9"), "ABC-9");
  assert.equal(shortLinkLabel("https://linear.app/acme/issue/ENG-4/fix-login"), "ENG-4");
  for (const text of ["https://example.com", "see https://github.com/acme/app/pull/12", "https://example.com/a/pull/12", "https://", "https://:x"]) {
    assert.equal(shortLinkLabel(text), null, text);
  }
});
