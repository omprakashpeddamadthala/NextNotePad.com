import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createEmptyGoalDocument,
  formatDateKey,
  formatMonthKey,
  formatMonthLabel,
  formatWeekLabel,
  getISOWeekInfo,
  goalProgressStats,
  goalStorageFileName,
  parseGoalDocument,
  parseGoalStorageDescriptor,
  serializeGoalDocument,
  weekKeyToMonday,
} from "./goalModel";

test("goalStorageFileName generates monthly and weekly JSON names", () => {
  assert.equal(goalStorageFileName("monthly", "2026-12"), "monthly-2026-12.json");
  assert.equal(goalStorageFileName("weekly", "2026-W50"), "weekly-2026-W50.json");
});

test("getISOWeekInfo computes ISO week numbers and weekKey", () => {
  // 2026-12-13 is Sunday in ISO Week 50 of 2026 (Mon Dec 7 - Sun Dec 13)
  const dec13 = getISOWeekInfo(new Date(2026, 11, 13));
  assert.equal(dec13.weekYear, 2026);
  assert.equal(dec13.week, 50);
  assert.equal(dec13.weekKey, "2026-W50");

  // 2026-01-01 is Thursday -> Week 1 of 2026
  const jan1 = getISOWeekInfo(new Date(2026, 0, 1));
  assert.equal(jan1.weekKey, "2026-W01");
});

test("weekKeyToMonday and formatWeekLabel return Monday-Sunday range", () => {
  const monday = weekKeyToMonday("2026-W50");
  assert.ok(monday);
  assert.equal(formatDateKey(monday), "2026-12-07");
  assert.match(formatWeekLabel("2026-W50"), /^Week 50 · Dec 7 – Dec 13, 2026$/);
});

test("formatMonthKey and formatMonthLabel zero-pad months", () => {
  assert.equal(formatMonthKey(2026, 0), "2026-01");
  assert.equal(formatMonthLabel("2026-12"), "December 2026");
});

test("serializeGoalDocument and parseGoalDocument round-trip cleanly", () => {
  const doc = createEmptyGoalDocument("weekly", "2026-W50", 1700000000000);
  doc.goals = [
    { id: "1", text: "Ship calendar week numbers", done: true, priority: "high", tag: "UI" },
    { id: "2", text: "Verify Drive auto sync", done: false, priority: "medium" },
  ];

  const raw = serializeGoalDocument(doc);
  const parsed = parseGoalDocument(raw, "weekly", "2026-W50");

  assert.equal(parsed.title, "Week 50 Goals (2026)");
  assert.equal(parsed.goals.length, 2);
  assert.equal(parsed.goals[0]?.done, true);
  assert.equal(parsed.goals[0]?.priority, "high");
  assert.equal(parsed.goals[0]?.tag, "UI");
  assert.equal(parsed.goals[1]?.done, false);
});

test("parseGoalStorageDescriptor recognizes monthly and weekly files only", () => {
  assert.deepEqual(parseGoalStorageDescriptor("monthly-2026-12.json"), {
    scope: "monthly",
    periodKey: "2026-12",
    label: "December 2026",
  });
  assert.equal(parseGoalStorageDescriptor("weekly-2026-W50.json")?.scope, "weekly");
  assert.equal(parseGoalStorageDescriptor("ideal.json"), null);
  assert.equal(parseGoalStorageDescriptor("daily-2026-12-13.json"), null);
});

test("goalProgressStats computes counts, percentage, and highPending", () => {
  assert.deepEqual(goalProgressStats([]), {
    done: 0,
    total: 0,
    percent: 0,
    highPending: 0,
  });
  assert.deepEqual(
    goalProgressStats([
      { id: "1", text: "a", done: true, priority: "high" },
      { id: "2", text: "b", done: false, priority: "high" },
      { id: "3", text: "c", done: true, priority: "medium" },
    ]),
    { done: 2, total: 3, percent: 67, highPending: 1 },
  );
});
