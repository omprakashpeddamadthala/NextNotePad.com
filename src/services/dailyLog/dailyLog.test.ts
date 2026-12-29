import { test } from "node:test";
import assert from "node:assert/strict";
import { findOpenTasks, setTaskDone } from "@/services/tasks/taskLines";
import { carriedForward, createDailyLog, firstEmptyTaskLine, standupSummary } from "./dailyLogText";

const YESTERDAY = `# 2026-12-28

## Done
- Fixed login

## Next
- [ ] Write tests
- [x] Review PR
- [ ]

## Blocked
- [ ] Deploy, waiting for access
`;

test("finds open tasks outside code blocks", () => {
  const note = "- [ ] one\r\n* [x] two\n  + [ ] three  \n- [ ] \n```\n- [ ] code\n```\n- [] no\n[ ] no\n- [ ] four";
  assert.deepEqual(
    findOpenTasks(note).map((t) => [t.line, t.text]),
    [[1, "one"], [3, "three"], [10, "four"]],
  );
});

test("ticks only the exact line, and keeps line endings", () => {
  const note = "a\r\n- [ ] one [ ] x\r\nb";
  const [task] = findOpenTasks(note);
  const ticked = setTaskDone(note, task, true);
  assert.equal(ticked?.content, "a\r\n- [x] one [ ] x\r\nb");
  assert.equal(setTaskDone(ticked!.content, { ...task, raw: ticked!.raw }, false)?.content, note);
  assert.equal(setTaskDone("new first line\r\n" + note, task, true), null);
  assert.equal(setTaskDone("", task, true), null);
});

test("a new log carries open tasks and nothing else", () => {
  const log = createDailyLog("2026-12-29", YESTERDAY);
  assert.deepEqual(findOpenTasks(log).map((t) => t.text), ["Write tests", "Deploy, waiting for access"]);
  assert.ok(log.indexOf("Write tests") < log.indexOf("## Blocked"));
  assert.ok(log.indexOf("Deploy") > log.indexOf("## Blocked"));
  assert.ok(!log.includes("Review PR") && !log.includes("Fixed login"));
  assert.equal(log.split("\n")[firstEmptyTaskLine(log) - 1], "- [ ] ");
  assert.deepEqual(findOpenTasks(createDailyLog("2026-12-29", null)), []);
  // Old text notes have no sections.
  assert.match(createDailyLog("2026-12-29", "- [ ] from txt"), /## Next\n\n- \[ \] from txt\n/);
});

test("standup takes Done from the previous log and the rest from today", () => {
  const today = createDailyLog("2026-12-29", YESTERDAY).replace("- [ ] Write tests", "- [x] Write tests\n- [ ] Ship it");
  assert.equal(
    standupSummary(today, YESTERDAY),
    "Done\n- Fixed login\n- Review PR\n\nNext\n- Ship it\n\nBlocked\n- Deploy, waiting for access",
  );
  assert.match(standupSummary(createDailyLog("2026-12-29", null), null) ?? "", /^Done\n- None/);
  assert.equal(standupSummary("just text", YESTERDAY), null);
});

test("hides only daily notes whose tasks were copied on", () => {
  const names = ["2026-12-01.txt", "2026-12-20.txt", "2026-12-28.md", "2026-12-29.md", "2027-01-05.md", "ideas.md"];
  assert.deepEqual([...carriedForward(names, "2026-12-29")], ["2026-12-20.txt", "2026-12-28.md"]);
  assert.deepEqual([...carriedForward(["2026-12-28.md"], "2026-12-29")], []);
});
