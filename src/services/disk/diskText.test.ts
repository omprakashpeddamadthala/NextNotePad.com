import { test } from "node:test";
import assert from "node:assert/strict";
import { decodeDiskText, encodeDiskText, isDiskFile, newDiskFileId } from "./diskText";

const bytes = (text: string) => new TextEncoder().encode(text);

test("a file comes back byte for byte, with or without a byte-order mark", () => {
  for (const text of ["a\r\nb\r\n", "नमस्ते 🚀", "", "\uFEFFname,age\n"]) {
    assert.deepEqual(bytes(encodeDiskText(decodeDiskText(bytes(text)))), bytes(text));
  }
  assert.deepEqual(decodeDiskText(bytes("\uFEFFx")), { text: "x", bom: true });
});

test("files that saving would damage are refused", () => {
  assert.throws(() => decodeDiskText(Uint8Array.from([0x63, 0x61, 0x66, 0xe9])), /not a UTF-8/); // Latin-1 "café"
  assert.throws(() => decodeDiskText(Uint8Array.from([0xff, 0xfe, 0x61, 0x00])), /not a UTF-8/); // UTF-16
  assert.throws(() => decodeDiskText(Uint8Array.from([0x50, 0x4b, 0x00, 0x01])), /not a text file/);
  assert.throws(() => decodeDiskText(new Uint8Array(20 * 1024 * 1024 + 1)), /larger than/);
});

test("a computer file never looks like a saved note", () => {
  assert.ok(isDiskFile(newDiskFileId()));
  assert.ok(!isDiskFile(crypto.randomUUID()));
});
