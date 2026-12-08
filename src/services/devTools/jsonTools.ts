import YAML from "yaml";

export function formatJsonWithIndent(input: string, indent: number | "\t" = 2): string {
  const parsed: unknown = JSON.parse(input);
  return JSON.stringify(parsed, null, indent);
}

export function minifyJsonText(input: string): string {
  return JSON.stringify(JSON.parse(input));
}

export function validateJson(input: string): { valid: true; summary: string } | { valid: false; error: string; line?: number; column?: number } {
  try {
    const parsed: unknown = JSON.parse(input);
    const kind = Array.isArray(parsed)
      ? `Array (${parsed.length} items)`
      : parsed === null
        ? "null"
        : typeof parsed === "object"
          ? `Object (${Object.keys(parsed as Record<string, unknown>).length} keys)`
          : typeof parsed;
    return { valid: true, summary: `Valid JSON — ${kind}` };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Invalid JSON";
    const posMatch = msg.match(/position\s+(\d+)/i);
    if (posMatch) {
      const pos = Number(posMatch[1]);
      const slice = input.slice(0, pos);
      const lines = slice.split("\n");
      return {
        valid: false,
        error: msg,
        line: lines.length,
        column: lines[lines.length - 1].length + 1,
      };
    }
    return { valid: false, error: msg };
  }
}

function sortValueKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortValueKeys);
  if (value && typeof value === "object") {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort((a, b) => a.localeCompare(b))) {
      sorted[key] = sortValueKeys((value as Record<string, unknown>)[key]);
    }
    return sorted;
  }
  return value;
}

export function sortJsonKeys(input: string): string {
  return JSON.stringify(sortValueKeys(JSON.parse(input)), null, 2);
}

export function flattenJson(input: string): string {
  const parsed: unknown = JSON.parse(input);
  const out: Record<string, unknown> = {};
  function walk(val: unknown, prefix: string) {
    if (Array.isArray(val)) {
      if (val.length === 0) {
        out[prefix] = [];
        return;
      }
      val.forEach((item, idx) => walk(item, prefix ? `${prefix}[${idx}]` : `[${idx}]`));
    } else if (val && typeof val === "object") {
      const entries = Object.entries(val as Record<string, unknown>);
      if (entries.length === 0 && prefix) {
        out[prefix] = {};
        return;
      }
      for (const [k, v] of entries) {
        walk(v, prefix ? `${prefix}.${k}` : k);
      }
    } else {
      out[prefix || "value"] = val;
    }
  }
  walk(parsed, "");
  return JSON.stringify(out, null, 2);
}

export function unflattenJson(input: string): string {
  const flat = JSON.parse(input) as Record<string, unknown>;
  if (!flat || typeof flat !== "object" || Array.isArray(flat)) {
    throw new Error("Expected a flat JSON object");
  }
  const root: Record<string, unknown> = {};
  for (const [rawKey, val] of Object.entries(flat)) {
    const parts = rawKey
      .replace(/\[(\d+)\]/g, ".$1")
      .split(".")
      .filter(Boolean);
    let curr: Record<string, unknown> | unknown[] = root;
    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      const nextIsIndex = /^\d+$/.test(parts[i + 1]);
      if (Array.isArray(curr)) {
        const idx = Number(part);
        if (!curr[idx] || typeof curr[idx] !== "object") {
          curr[idx] = nextIsIndex ? [] : {};
        }
        curr = curr[idx] as Record<string, unknown> | unknown[];
      } else {
        if (!curr[part] || typeof curr[part] !== "object") {
          curr[part] = nextIsIndex ? [] : {};
        }
        curr = curr[part] as Record<string, unknown> | unknown[];
      }
    }
    const last = parts[parts.length - 1];
    if (Array.isArray(curr)) curr[Number(last)] = val;
    else curr[last] = val;
  }
  return JSON.stringify(root, null, 2);
}

export function jsonToTypeScript(input: string, rootName = "Root"): string {
  const parsed: unknown = JSON.parse(input);
  const interfaces: string[] = [];
  const seenNames = new Map<string, number>();

  function uniqueName(raw: string): string {
    const pascal = raw
      .replace(/[^a-zA-Z0-9]+/g, " ")
      .trim()
      .split(/\s+/)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join("") || "Item";
    const count = seenNames.get(pascal) ?? 0;
    seenNames.set(pascal, count + 1);
    return count === 0 ? pascal : `${pascal}${count + 1}`;
  }

  function inferType(val: unknown, nameHint: string): string {
    if (val === null) return "null";
    if (Array.isArray(val)) {
      if (val.length === 0) return "unknown[]";
      const elementTypes = Array.from(new Set(val.map((item) => inferType(item, `${nameHint}Item`))));
      const union = elementTypes.length > 1 ? `(${elementTypes.join(" | ")})` : elementTypes[0];
      return `${union}[]`;
    }
    if (typeof val === "object") {
      const ifaceName = uniqueName(nameHint);
      const lines = Object.entries(val as Record<string, unknown>).map(([k, v]) => {
        const safeKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) ? k : JSON.stringify(k);
        return `  ${safeKey}: ${inferType(v, k)};`;
      });
      interfaces.push(`export interface ${ifaceName} {\n${lines.join("\n")}\n}`);
      return ifaceName;
    }
    return typeof val;
  }

  const rootType = inferType(parsed, rootName);
  if (interfaces.length === 0) {
    return `export type ${rootName} = ${rootType};`;
  }
  if (!Array.isArray(parsed) && parsed && typeof parsed === "object") {
    return interfaces.reverse().join("\n\n");
  }
  return `${interfaces.reverse().join("\n\n")}\n\nexport type ${rootName} = ${rootType};`;
}

export function inferJsonSchema(input: string): string {
  const parsed: unknown = JSON.parse(input);
  function build(val: unknown): Record<string, unknown> {
    if (val === null) return { type: "null" };
    if (Array.isArray(val)) {
      return {
        type: "array",
        items: val.length > 0 ? build(val[0]) : {},
      };
    }
    if (typeof val === "object") {
      const entries = Object.entries(val as Record<string, unknown>);
      const properties: Record<string, unknown> = {};
      for (const [k, v] of entries) {
        properties[k] = build(v);
      }
      return {
        type: "object",
        properties,
        required: entries.map(([k]) => k),
      };
    }
    if (typeof val === "number") {
      return { type: Number.isInteger(val) ? "integer" : "number" };
    }
    return { type: typeof val };
  }
  return JSON.stringify(
    { $schema: "https://json-schema.org/draft/2020-12/schema", ...build(parsed) },
    null,
    2,
  );
}

export function queryJsonPath(input: string, pathExpr: string): string {
  const data: unknown = JSON.parse(input);
  const expr = pathExpr.trim();
  if (!expr || expr === "$") return JSON.stringify(data, null, 2);

  const tokens = expr
    .replace(/^\$\.?/, "")
    .replace(/\[(\*|\d+)\]/g, ".$1")
    .split(".")
    .filter(Boolean);

  let results: unknown[] = [data];
  for (const token of tokens) {
    const next: unknown[] = [];
    for (const item of results) {
      if (token === "*") {
        if (Array.isArray(item)) next.push(...item);
        else if (item && typeof item === "object") next.push(...Object.values(item as Record<string, unknown>));
      } else if (/^\d+$/.test(token) && Array.isArray(item)) {
        const idx = Number(token);
        if (idx in item) next.push(item[idx]);
      } else if (item && typeof item === "object" && !Array.isArray(item)) {
        const rec = item as Record<string, unknown>;
        if (token in rec) next.push(rec[token]);
      }
    }
    results = next;
  }
  return JSON.stringify(results.length === 1 ? results[0] : results, null, 2);
}

export function formatYamlText(input: string): string {
  const doc = YAML.parse(input);
  return YAML.stringify(doc, { indent: 2 });
}

export function yamlToJsonText(input: string): string {
  const parsed: unknown = YAML.parse(input);
  return JSON.stringify(parsed, null, 2);
}

export function jsonToYamlText(input: string): string {
  const parsed: unknown = JSON.parse(input);
  return YAML.stringify(parsed, { indent: 2 });
}

export function formatXmlText(input: string): string {
  const xml = input.trim();
  const formatted: string[] = [];
  const reg = /(>)(<)(\/*)/g;
  const spaced = xml.replace(reg, "$1\n$2$3");
  let pad = 0;
  for (const rawLine of spaced.split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;
    let indentChange = 0;
    if (/^<\/\w/.test(line)) {
      pad = Math.max(0, pad - 1);
    } else if (/^<\w[^>]*[^/]>.*<\/\w/.test(line) || /^<\?/.test(line) || /^<!/.test(line) || /\/>$/.test(line)) {
      indentChange = 0;
    } else if (/^<\w/.test(line)) {
      indentChange = 1;
    }
    formatted.push(`${"  ".repeat(pad)}${line}`);
    pad += indentChange;
  }
  return formatted.join("\n");
}

export function minifyXmlText(input: string): string {
  return input
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/>\s+</g, "><")
    .trim();
}

export function validateXmlText(input: string): { valid: boolean; message: string } {
  if (typeof DOMParser === "undefined") {
    return { valid: input.trim().startsWith("<"), message: "Basic XML check passed." };
  }
  const doc = new DOMParser().parseFromString(input, "application/xml");
  const parseError = doc.querySelector("parsererror");
  if (parseError) {
    return { valid: false, message: parseError.textContent?.trim() || "Malformed XML" };
  }
  return { valid: true, message: `Valid XML — root <${doc.documentElement.tagName}>` };
}

const SQL_KEYWORDS = [
  "SELECT", "FROM", "WHERE", "AND", "OR", "INNER JOIN", "LEFT JOIN", "RIGHT JOIN",
  "FULL JOIN", "JOIN", "ON", "GROUP BY", "ORDER BY", "HAVING", "LIMIT", "OFFSET",
  "INSERT INTO", "VALUES", "UPDATE", "SET", "DELETE FROM", "CREATE TABLE", "ALTER TABLE",
  "UNION ALL", "UNION",
];

export function formatSqlText(input: string): string {
  let sql = input.replace(/\s+/g, " ").trim();
  for (const kw of SQL_KEYWORDS) {
    const pattern = new RegExp(`\\b${kw.replace(/\s+/g, "\\s+")}\\b`, "gi");
    sql = sql.replace(pattern, `\n${kw}`);
  }
  return sql
    .replace(/^\n+/, "")
    .split("\n")
    .map((line) => line.trim())
    .map((line) => (/^(AND|OR|ON)\b/i.test(line) ? `  ${line}` : line))
    .join("\n");
}

export function minifySqlText(input: string): string {
  return input
    .replace(/--.*$/gm, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function parseCsvRows(csv: string): string[][] {
  return csv
    .trim()
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0)
    .map((line) => {
      const cells: string[] = [];
      let curr = "";
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"' && line[i + 1] === '"') {
          curr += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = !inQuotes;
        } else if (ch === "," && !inQuotes) {
          cells.push(curr.trim());
          curr = "";
        } else {
          curr += ch;
        }
      }
      cells.push(curr.trim());
      return cells;
    });
}

function sqlLiteral(val: unknown): string {
  if (val === null || val === undefined || val === "") return "NULL";
  if (typeof val === "number" && Number.isFinite(val)) return String(val);
  if (typeof val === "boolean") return val ? "TRUE" : "FALSE";
  const str = String(val);
  if (/^-?\d+(\.\d+)?$/.test(str)) return str;
  return `'${str.replace(/'/g, "''")}'`;
}

export function csvToSqlInserts(csv: string, tableName = "records"): string {
  const rows = parseCsvRows(csv);
  if (rows.length < 2) throw new Error("CSV needs a header row and at least one data row.");
  const headers = rows[0].map((h) => h.replace(/[^a-zA-Z0-9_]/g, "_") || "col");
  const values = rows
    .slice(1)
    .map((r) => `(${headers.map((_, i) => sqlLiteral(r[i] ?? null)).join(", ")})`)
    .join(",\n  ");
  return `INSERT INTO ${tableName} (${headers.join(", ")})\nVALUES\n  ${values};`;
}

export function jsonToSqlInserts(jsonText: string, tableName = "records"): string {
  const parsed: unknown = JSON.parse(jsonText);
  const rows = Array.isArray(parsed) ? parsed : [parsed];
  if (rows.length === 0) throw new Error("Provide at least one JSON object.");
  const first = rows[0];
  if (!first || typeof first !== "object" || Array.isArray(first)) {
    throw new Error("Expected a JSON object or array of objects.");
  }
  const cols = Object.keys(first as Record<string, unknown>);
  const values = rows
    .map((row) => {
      const rec = (row && typeof row === "object" ? row : {}) as Record<string, unknown>;
      return `(${cols.map((c) => sqlLiteral(rec[c])).join(", ")})`;
    })
    .join(",\n  ");
  return `INSERT INTO ${tableName} (${cols.join(", ")})\nVALUES\n  ${values};`;
}

export function listToSqlInClause(input: string, column = "id"): string {
  const items = input
    .split(/[\r\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (items.length === 0) return `${column} IN ()`;
  return `${column} IN (${items.map((item) => sqlLiteral(item)).join(", ")})`;
}

const FIRST_NAMES = ["Aarav", "Priya", "Rohan", "Ananya", "Vikram", "Maya", "Kabir", "Neha", "Liam", "Sophia"];
const LAST_NAMES = ["Sharma", "Patel", "Reddy", "Verma", "Nair", "Mehta", "Kapoor", "Rao", "Chen", "Walker"];
const CITIES = ["Hyderabad", "Bengaluru", "Mumbai", "Pune", "Delhi", "Chennai", "Austin", "London"];
const ROLES = ["Developer", "Designer", "Product Manager", "DevOps Engineer", "QA Lead"];

export function generateMockData(count: number, format: "json" | "csv" | "sql" | "typescript"): string {
  const safeCount = Math.max(1, Math.min(50, Math.floor(count)));
  const records = Array.from({ length: safeCount }, (_, i) => {
    const first = FIRST_NAMES[i % FIRST_NAMES.length];
    const last = LAST_NAMES[(i * 3) % LAST_NAMES.length];
    return {
      id: i + 1,
      name: `${first} ${last}`,
      email: `${first.toLowerCase()}.${last.toLowerCase()}${i + 1}@example.com`,
      role: ROLES[i % ROLES.length],
      city: CITIES[i % CITIES.length],
      active: i % 4 !== 0,
    };
  });

  if (format === "json") return JSON.stringify(records, null, 2);
  if (format === "csv") {
    const header = "id,name,email,role,city,active";
    const lines = records.map((r) => `${r.id},"${r.name}",${r.email},"${r.role}",${r.city},${r.active}`);
    return [header, ...lines].join("\n");
  }
  if (format === "sql") return jsonToSqlInserts(JSON.stringify(records), "users");
  return `export interface MockUser {\n  id: number;\n  name: string;\n  email: string;\n  role: string;\n  city: string;\n  active: boolean;\n}\n\nexport const MOCK_USERS: MockUser[] = ${JSON.stringify(records, null, 2)};`;
}
