import { test } from "node:test";
import assert from "node:assert/strict";
import { fillFields } from "@/services/snippets/snippetText";
import { invalidValueLines, parseValues } from "./environments";

test("reads names and values, keeping = inside a value", () => {
  assert.deepEqual(parseValues("# dev\nhost = web1.example.com\r\n\nquery=a=b&c=1\nempty =\nnonsense"), {
    host: "web1.example.com",
    query: "a=b&c=1",
  });
});

test("points at lines that are not a value", () => {
  assert.deepEqual(invalidValueLines("# note\nhost = x\n\nport 80\n9name = y\nempty ="), [4, 5]);
});

test("fills only known fields and leaves dates, secrets and the rest", () => {
  assert.equal(
    fillFields("ssh {{ host }} -p {{port}} ${{ secrets.KEY }} {{date}}", { host: "$1.dev" }),
    "ssh $1.dev -p {{port}} ${{ secrets.KEY }} {{date}}",
  );
});
