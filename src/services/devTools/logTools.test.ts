import { test } from "node:test";
import assert from "node:assert/strict";
import { filterLog, LOG_LEVELS, logColumns, maskLog, parseLog, type LogLevel } from "./logTools";

const LOG = [
  "2026-12-30 09:00:01 INFO  started",
  "2026-12-30 09:00:02 ERROR Payment failed",
  "  at pay (app.js:10)",
  "Caused by: timeout",
  "",
  '{"level":"warn","msg":"slow","ms":900}',
  '{"level":50,"msg":"pino error"}',
  "level=debug msg=\"cache miss\"",
  "plain text without a level",
].join("\n");

test("reads the level from text, JSON and key=value lines, and keeps stack traces with their error", () => {
  assert.deepEqual(
    parseLog(LOG).map((line) => [line.number, line.level]),
    [[1, "info"], [2, "error"], [3, "error"], [4, "error"], [6, "warn"], [7, "error"], [8, "debug"], [9, "other"]],
  );
});

test("ordinary words are not a level", () => {
  assert.equal(parseLog("no error here")[0].level, "other");
  assert.equal(parseLog("GET /info 200")[0].level, "other");
});

test("filters by level and by every word", () => {
  const lines = parseLog(LOG);
  const only = (...levels: LogLevel[]) => new Set(levels);
  assert.deepEqual(filterLog(lines, only("error"), "").map((l) => l.number), [2, 3, 4, 7]);
  assert.deepEqual(filterLog(lines, new Set(LOG_LEVELS), "PAYMENT failed").map((l) => l.number), [2]);
  assert.deepEqual(filterLog(lines, only(), ""), []);
});

test("hides emails, tokens and passwords but keeps the rest", () => {
  const cases: [string, string][] = [
    ["user asha@example.com logged in", "user [hidden] logged in"],
    ["Authorization: Bearer abc.def-123456", "Authorization: Bearer [hidden]"],
    ['{"password":"hunter2","id":7}', '{"password":"[hidden]","id":7}'],
    ["GET /x?token=abc123&page=2", "GET /x?token=[hidden]&page=2"],
    ["key AKIAIOSFODNN7EXAMPLE used", "key [hidden] used"],
    ["took 120 ms, tokens left", "took 120 ms, tokens left"],
  ];
  for (const [input, expected] of cases) assert.equal(maskLog(input), expected);
});

test("time, level and message come first in the table", () => {
  assert.deepEqual(logColumns(parseLog('{"user":1,"msg":"a","level":"info"}\n{"user":2,"time":1,"path":"/"}')), ["time", "level", "msg", "user", "path"]);
});
