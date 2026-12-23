import test from "node:test";
import assert from "node:assert/strict";
import {
  UndoHistoryStack,
  findAllMatches,
  getLineAndColumn,
  getOffsetForLine,
  indentLines,
  replaceSelectionRange,
  toggleLinePrefix,
  wrapSelection,
} from "./textBufferUtils";

test("getLineAndColumn computes 1-based line, column, and totalLines", () => {
  const text = "alpha\nbeta\ngamma";
  assert.deepEqual(getLineAndColumn(text, 0), { line: 1, column: 1, totalLines: 3 });
  assert.deepEqual(getLineAndColumn(text, 5), { line: 1, column: 6, totalLines: 3 });
  assert.deepEqual(getLineAndColumn(text, 6), { line: 2, column: 1, totalLines: 3 });
  assert.deepEqual(getLineAndColumn(text, 10), { line: 2, column: 5, totalLines: 3 });
  assert.deepEqual(getLineAndColumn(text, text.length), { line: 3, column: 6, totalLines: 3 });
});

test("getOffsetForLine maps line numbers to character offsets", () => {
  const text = "first\nsecond\nthird";
  assert.equal(getOffsetForLine(text, 1), 0);
  assert.equal(getOffsetForLine(text, 2), 6);
  assert.equal(getOffsetForLine(text, 3), 13);
  assert.equal(getOffsetForLine(text, 99), text.length);
});

test("replaceSelectionRange inserts at caret and replaces active selection", () => {
  const insert = replaceSelectionRange("hello world", 5, 5, " brave");
  assert.equal(insert.nextText, "hello brave world");
  assert.equal(insert.nextStart, 11);
  assert.equal(insert.nextEnd, 11);

  const replace = replaceSelectionRange("hello world", 6, 11, "mobile");
  assert.equal(replace.nextText, "hello mobile");
  assert.equal(replace.nextStart, 12);
  assert.equal(replace.nextEnd, 12);
});

test("wrapSelection wraps selection and keeps inner selection or centers caret", () => {
  const empty = wrapSelection("hello ", 6, 6, "**");
  assert.equal(empty.nextText, "hello ****");
  assert.equal(empty.nextStart, 8);
  assert.equal(empty.nextEnd, 8);

  const selected = wrapSelection("hello world", 6, 11, "**");
  assert.equal(selected.nextText, "hello **world**");
  assert.equal(selected.nextStart, 8);
  assert.equal(selected.nextEnd, 13);
});

test("toggleLinePrefix adds and removes prefix across single and multiple lines", () => {
  const added = toggleLinePrefix("buy milk\nwalk dog", 0, 14, "- [ ] ");
  assert.equal(added.nextText, "- [ ] buy milk\n- [ ] walk dog");

  const removed = toggleLinePrefix(
    added.nextText,
    added.nextStart,
    added.nextEnd,
    "- [ ] ",
  );
  assert.equal(removed.nextText, "buy milk\nwalk dog");
});

test("indentLines inserts indent at caret or indents all selected lines", () => {
  const single = indentLines("abc", 1, 1, "  ");
  assert.equal(single.nextText, "  ".length ? "a  bc" : "abc");
  assert.equal(single.nextStart, 3);

  const multi = indentLines("one\ntwo", 1, 6, "  ");
  assert.equal(multi.nextText, "  one\n  two");
});

test("findAllMatches finds case-insensitive non-overlapping matches", () => {
  const matches = findAllMatches("Note note NOTE", "note");
  assert.deepEqual(matches, [
    { start: 0, end: 4 },
    { start: 5, end: 9 },
    { start: 10, end: 14 },
  ]);
  assert.deepEqual(findAllMatches("abc", ""), []);
});

test("UndoHistoryStack coalesces rapid typing and respects force boundaries", () => {
  const stack = new UndoHistoryStack("");
  stack.record("a", 1, 1, { now: 100 });
  stack.record("ab", 2, 2, { now: 200 });
  stack.record("abc", 3, 3, { now: 300 });
  stack.record("abc pasted", 10, 10, { forceBoundary: true, now: 350 });

  assert.equal(stack.canUndo(), true);
  assert.equal(stack.canRedo(), false);

  const firstUndo = stack.undo();
  assert.equal(firstUndo?.value, "abc");

  const secondUndo = stack.undo();
  assert.equal(secondUndo?.value, "");
  assert.equal(stack.canUndo(), false);

  const redo = stack.redo();
  assert.equal(redo?.value, "abc");
});
