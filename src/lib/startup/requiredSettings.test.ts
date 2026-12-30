import assert from "node:assert/strict";
import test from "node:test";
import { missingSettings } from "./requiredSettings";

const DB = "postgresql://user:hidden-password@localhost/db";

test("nothing is missing when both settings are there", () => {
  assert.deepEqual(missingSettings({ DATABASE_URL: DB, JWT_SECRET: "x" }), []);
  assert.deepEqual(missingSettings({ JDBC_DATABASE_URL: "jdbc:postgresql://localhost/db", JWT_SECRET: "x" }), []);
});

test("names every missing setting, also when it is empty, and never shows a value", () => {
  assert.equal(missingSettings({}).length, 2);
  const [only] = missingSettings({ DATABASE_URL: DB, JWT_SECRET: "" });
  assert.match(only, /^JWT_SECRET/);
  assert.doesNotMatch(only, /hidden-password/);
});
