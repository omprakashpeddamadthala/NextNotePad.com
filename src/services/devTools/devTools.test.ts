import { test } from "node:test";
import assert from "node:assert/strict";
import {
  csvToSqlInserts,
  flattenJson,
  formatJsonWithIndent,
  JsonInputError,
  jsonToTypeScript,
  queryJsonPath,
  sortJsonKeys,
  unflattenJson,
  validateJson,
  yamlToJsonText,
} from "./jsonTools";
import {
  base32Decode,
  base32Encode,
  binaryToText,
  hexDecode,
  hexEncode,
  morseToText,
  runRegexTest,
  textToBinary,
  textToMorse,
  unicodeEscape,
  unicodeUnescape,
} from "./regexTextTools";
import { chmodToSymbolic, decodeJwtDetailed, signHsJwt } from "./cryptoTools";
import {
  calculateIpv4Subnet,
  curlToCode,
  explainCronExpression,
  inspectAndCleanUrl,
  parseSemver,
} from "./networkGitTools";
import { generateClampCss, parseHexColor, wcagContrastRatio } from "./designTools";
import { DEV_TOOLS } from "./registry";
import { DEV_TOOL_COUNT } from "@/lib/constants/devTools";

test("JSON tools validate, sort, flatten, unflatten, query and infer TS", () => {
  assert.equal(validateJson('{"a":1}'), "Valid JSON — Object (1 keys)");

  const sorted = JSON.parse(sortJsonKeys('{"b":1,"a":2}')) as Record<string, number>;
  assert.deepEqual(Object.keys(sorted), ["a", "b"]);

  const flat = JSON.parse(flattenJson('{"user":{"name":"Aarav"}}')) as Record<string, string>;
  assert.equal(flat["user.name"], "Aarav");
  assert.deepEqual(JSON.parse(unflattenJson(JSON.stringify(flat))), { user: { name: "Aarav" } });

  assert.equal(JSON.parse(queryJsonPath('{"items":[{"name":"a"},{"name":"b"}]}', "$.items[*].name")).length, 2);
  assert.match(jsonToTypeScript('{"id":1,"name":"dev"}', "User"), /export interface User/);
  assert.match(csvToSqlInserts("id,name\n1,Aarav", "users"), /INSERT INTO users/);
  assert.equal(JSON.parse(yamlToJsonText("port: 3000")).port, 3000);
});

test("Invalid JSON always reports where the error is", () => {
  const cases: [string, number, number][] = [
    ['{"a":1,}', 1, 8],
    ['{"a":1 "b":2}', 1, 8],
    ["{a:1}", 1, 2],
    ['{"a":', 1, 6],
    ['{"a":tru}', 1, 6],
    ['{\n "x": 1,\n "y": foo\n}', 3, 7],
    ['{"a":1} // note', 1, 9],
  ];
  for (const [input, line, column] of cases) {
    assert.throws(
      () => formatJsonWithIndent(input),
      (err) => err instanceof JsonInputError && err.line === line && err.column === column,
      input,
    );
  }
});

test("Encoders and regex tools round-trip cleanly", () => {
  const sample = "NextNotePad";
  assert.equal(hexDecode(hexEncode(sample)), sample);
  assert.equal(binaryToText(textToBinary(sample)), sample);
  assert.equal(base32Decode(base32Encode(sample)), sample);
  assert.equal(unicodeUnescape(unicodeEscape("Hi ₹")), "Hi ₹");
  assert.equal(morseToText(textToMorse("SOS 123")), "SOS 123");

  const reRes = runRegexTest("(\\d+)", "g", "v10 and v20", "X");
  assert.equal(reRes.matches.length, 2);
  assert.equal(reRes.matches[0].groups[0], "10");
  assert.equal(reRes.replaced, "vX and vX");
});

test("Crypto, JWT and chmod helpers work cleanly", async () => {
  const token = await signHsJwt('{"sub":"u1","role":"admin"}', "secret-key", "HS256");
  const decoded = decodeJwtDetailed(token);
  assert.equal(decoded.header.alg, "HS256");
  assert.equal(decoded.payload.sub, "u1");

  const perm = chmodToSymbolic("755");
  assert.equal(perm.symbolic, "rwxr-xr-x");
});

test("Network, cURL, Cron, SemVer, Color and CSS helpers work cleanly", () => {
  const fetchCode = curlToCode('curl -X POST https://api.example.com/items -d \'{"ok":true}\'', "fetch");
  assert.match(fetchCode, /method: "POST"/);

  const cleaned = inspectAndCleanUrl("https://example.com/?utm_source=x&id=42");
  assert.equal(cleaned.cleanedUrl, "https://example.com/?id=42");

  const subnet = calculateIpv4Subnet("192.168.1.4/24");
  assert.equal(subnet.network, "192.168.1.0");
  assert.equal(subnet.broadcast, "192.168.1.255");
  assert.equal(subnet.usableHosts, 254);

  const cron = explainCronExpression("*/15 * * * *");
  assert.equal(cron.valid, true);
  assert.equal(cron.nextRuns.length, 5);

  const sv = parseSemver("1.2.3-rc.1");
  assert.equal(sv.valid, true);
  assert.equal(sv.nextMinor, "1.3.0");

  assert.equal(parseHexColor("#fff")?.hex, "#FFFFFF");
  assert.equal(wcagContrastRatio("#000000", "#FFFFFF")?.ratio, 21);
  assert.match(generateClampCss(16, 32), /^clamp\(/);
});

test("The advertised tool count matches the tool list", () => {
  assert.equal(DEV_TOOL_COUNT, DEV_TOOLS.length);
});
