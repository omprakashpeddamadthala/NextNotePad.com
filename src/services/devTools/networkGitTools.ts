interface ParsedCurl {
  method: string;
  url: string;
  headers: Record<string, string>;
  body: string | null;
}

function parseCurlCommand(cmd: string): ParsedCurl {
  const normalized = cmd.replace(/\\\r?\n/g, " ").trim();
  const tokens: string[] = [];
  let curr = "";
  let quote: "'" | '"' | null = null;
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    if (quote) {
      if (ch === "\\" && quote === '"' && i + 1 < normalized.length) {
        curr += normalized[++i];
      } else if (ch === quote) {
        quote = null;
      } else {
        curr += ch;
      }
    } else if (ch === "'" || ch === '"') {
      quote = ch;
    } else if (/\s/.test(ch)) {
      if (curr) {
        tokens.push(curr);
        curr = "";
      }
    } else {
      curr += ch;
    }
  }
  if (curr) tokens.push(curr);

  let method = "";
  let url = "";
  const headers: Record<string, string> = {};
  let body: string | null = null;

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t === "curl") continue;
    if ((t === "-X" || t === "--request") && tokens[i + 1]) {
      method = tokens[++i].toUpperCase();
    } else if ((t === "-H" || t === "--header") && tokens[i + 1]) {
      const raw = tokens[++i];
      const idx = raw.indexOf(":");
      if (idx > 0) headers[raw.slice(0, idx).trim()] = raw.slice(idx + 1).trim();
    } else if ((t === "-d" || t === "--data" || t === "--data-raw" || t === "--data-binary") && tokens[i + 1]) {
      body = tokens[++i];
      if (!method) method = "POST";
    } else if (/^https?:\/\//i.test(t) || (!t.startsWith("-") && !url && t.includes("."))) {
      url = t;
    }
  }

  return {
    method: method || "GET",
    url: url || "https://api.example.com/resource",
    headers,
    body,
  };
}

export function curlToCode(
  cmd: string,
  target: "fetch" | "axios" | "python" | "go" | "php" | "httpie",
): string {
  const req = parseCurlCommand(cmd);
  const headerEntries = Object.entries(req.headers);

  if (target === "fetch") {
    const init: string[] = [`  method: ${JSON.stringify(req.method)}`];
    if (headerEntries.length) {
      init.push(`  headers: ${JSON.stringify(req.headers, null, 4).replace(/\n/g, "\n  ")}`);
    }
    if (req.body !== null) {
      init.push(`  body: ${JSON.stringify(req.body)}`);
    }
    return `const res = await fetch(${JSON.stringify(req.url)}, {\n${init.join(",\n")}\n});\nconst data = await res.json();`;
  }

  if (target === "axios") {
    const parts = [`  method: ${JSON.stringify(req.method.toLowerCase())}`, `  url: ${JSON.stringify(req.url)}`];
    if (headerEntries.length) parts.push(`  headers: ${JSON.stringify(req.headers, null, 4).replace(/\n/g, "\n  ")}`);
    if (req.body !== null) parts.push(`  data: ${JSON.stringify(req.body)}`);
    return `import axios from "axios";\n\nconst { data } = await axios({\n${parts.join(",\n")}\n});`;
  }

  if (target === "python") {
    const lines = ["import requests", ""];
    if (headerEntries.length) lines.push(`headers = ${JSON.stringify(req.headers, null, 4)}`);
    const args = [`${JSON.stringify(req.method)}`, `${JSON.stringify(req.url)}`];
    if (headerEntries.length) args.push("headers=headers");
    if (req.body !== null) args.push(`data=${JSON.stringify(req.body)}`);
    lines.push(`res = requests.request(${args.join(", ")})`);
    lines.push("print(res.text)");
    return lines.join("\n");
  }

  if (target === "go") {
    const bodyArg = req.body !== null ? `strings.NewReader(${JSON.stringify(req.body)})` : "nil";
    const hdrLines = headerEntries.map(([k, v]) => `\treq.Header.Set(${JSON.stringify(k)}, ${JSON.stringify(v)})`);
    return [
      `req, err := http.NewRequest(${JSON.stringify(req.method)}, ${JSON.stringify(req.url)}, ${bodyArg})`,
      ...(hdrLines.length ? hdrLines : []),
      `resp, err := http.DefaultClient.Do(req)`,
    ].join("\n");
  }

  if (target === "php") {
    const hdrs = headerEntries.map(([k, v]) => `    ${JSON.stringify(`${k}: ${v}`)}`).join(",\n");
    return [
      "<?php",
      `$ch = curl_init(${JSON.stringify(req.url)});`,
      `curl_setopt($ch, CURLOPT_CUSTOMREQUEST, ${JSON.stringify(req.method)});`,
      "curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);",
      ...(headerEntries.length ? [`curl_setopt($ch, CURLOPT_HTTPHEADER, [\n${hdrs}\n]);`] : []),
      ...(req.body !== null ? [`curl_setopt($ch, CURLOPT_POSTFIELDS, ${JSON.stringify(req.body)});`] : []),
      "$response = curl_exec($ch);",
    ].join("\n");
  }

  // httpie
  const pieces = [`http ${req.method} ${JSON.stringify(req.url)}`];
  for (const [k, v] of headerEntries) pieces.push(`${JSON.stringify(`${k}:${v}`)}`);
  if (req.body !== null) pieces.push(`--raw ${JSON.stringify(req.body)}`);
  return pieces.join(" \\\n  ");
}

const TRACKING_PARAM_PREFIXES = ["utm_", "fbclid", "gclid", "mc_cid", "mc_eid", "igshid", "ref_"];

export function inspectAndCleanUrl(rawUrl: string): {
  valid: boolean;
  protocol?: string;
  host?: string;
  pathname?: string;
  hash?: string;
  params: Array<{ key: string; value: string }>;
  cleanedUrl?: string;
  removedCount?: number;
  error?: string;
} {
  try {
    const u = new URL(rawUrl.trim());
    const params = Array.from(u.searchParams.entries()).map(([key, value]) => ({ key, value }));
    const cleaned = new URL(u.toString());
    let removedCount = 0;
    for (const key of Array.from(cleaned.searchParams.keys())) {
      const lower = key.toLowerCase();
      if (TRACKING_PARAM_PREFIXES.some((p) => lower === p || lower.startsWith(p))) {
        cleaned.searchParams.delete(key);
        removedCount++;
      }
    }
    return {
      valid: true,
      protocol: u.protocol,
      host: u.host,
      pathname: u.pathname,
      hash: u.hash,
      params,
      cleanedUrl: cleaned.toString(),
      removedCount,
    };
  } catch {
    return { valid: false, params: [], error: "Enter a full URL starting with http:// or https://" };
  }
}

function ipv4ToInt(ip: string): number {
  const parts = ip.trim().split(".");
  if (parts.length !== 4) throw new Error("Invalid IPv4 address");
  let out = 0;
  for (const part of parts) {
    if (!/^\d+$/.test(part)) throw new Error("Invalid IPv4 octet");
    const n = Number(part);
    if (n < 0 || n > 255) throw new Error("IPv4 octet must be 0–255");
    out = (out << 8) | n;
  }
  return out >>> 0;
}

function intToIpv4(num: number): string {
  return [(num >>> 24) & 255, (num >>> 16) & 255, (num >>> 8) & 255, num & 255].join(".");
}

export function calculateIpv4Subnet(cidrInput: string): {
  network: string;
  broadcast: string;
  netmask: string;
  wildcard: string;
  firstHost: string;
  lastHost: string;
  totalAddresses: number;
  usableHosts: number;
  prefix: number;
  binaryIp: string;
} {
  const [ipPart, prefixPart = "24"] = cidrInput.trim().split("/");
  const prefix = Number(prefixPart);
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) {
    throw new Error("CIDR prefix must be between /0 and /32.");
  }
  const ipInt = ipv4ToInt(ipPart);
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const wildcard = (~mask) >>> 0;
  const network = (ipInt & mask) >>> 0;
  const broadcast = (network | wildcard) >>> 0;
  const totalAddresses = 2 ** (32 - prefix);
  const usableHosts = prefix >= 31 ? totalAddresses : Math.max(0, totalAddresses - 2);
  const firstHost = prefix >= 31 ? network : (network + 1) >>> 0;
  const lastHost = prefix >= 31 ? broadcast : (broadcast - 1) >>> 0;

  return {
    network: intToIpv4(network),
    broadcast: intToIpv4(broadcast),
    netmask: intToIpv4(mask),
    wildcard: intToIpv4(wildcard),
    firstHost: intToIpv4(firstHost),
    lastHost: intToIpv4(lastHost),
    totalAddresses,
    usableHosts,
    prefix,
    binaryIp: [
      (ipInt >>> 24) & 255,
      (ipInt >>> 16) & 255,
      (ipInt >>> 8) & 255,
      ipInt & 255,
    ]
      .map((o) => o.toString(2).padStart(8, "0"))
      .join("."),
  };
}

function matchCronField(expr: string, value: number, min: number, max: number): boolean {
  for (const part of expr.split(",")) {
    const [rangeStr, stepStr] = part.trim().split("/");
    const step = stepStr ? Math.max(1, Number(stepStr)) : 1;
    if (rangeStr === "*") {
      if ((value - min) % step === 0) return true;
      continue;
    }
    if (rangeStr.includes("-")) {
      const [s, e] = rangeStr.split("-").map(Number);
      if (value >= s && value <= e && (value - s) % step === 0) return true;
      continue;
    }
    const single = Number(rangeStr);
    if (!Number.isNaN(single) && single >= min && single <= max && value === single) return true;
  }
  return false;
}

const CRON_LIMITS = [[0, 59], [0, 23], [1, 31], [1, 12], [0, 7]];
/** Long enough to find 29 February. */
const CRON_SEARCH_DAYS = 366 * 9;

export function explainCronExpression(expr: string, now = new Date()): {
  valid: boolean;
  summary: string;
  nextRuns: string[];
  error?: string;
} {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) {
    return { valid: false, summary: "", nextRuns: [], error: "Standard cron expects 5 fields: minute hour day month weekday." };
  }
  const [minExpr, hourExpr, domExpr, monExpr, dowExpr] = parts;
  const fieldNames = ["minute", "hour", "day of month", "month", "day of week"];
  for (let i = 0; i < 5; i++) {
    if (!/^(\*|\d+(-\d+)?)(\/\d+)?(,(\*|\d+(-\d+)?)(\/\d+)?)*$/.test(parts[i])) {
      return { valid: false, summary: "", nextRuns: [], error: `Unsupported syntax in ${fieldNames[i]}: ${parts[i]}` };
    }
  }

  const outOfRange = parts.findIndex((part, i) =>
    (part.replace(/\/\d+/g, "").match(/\d+/g) ?? []).some((n) => Number(n) < CRON_LIMITS[i][0] || Number(n) > CRON_LIMITS[i][1]),
  );
  if (outOfRange !== -1) {
    const [min, max] = CRON_LIMITS[outOfRange];
    return { valid: false, summary: "", nextRuns: [], error: `The ${fieldNames[outOfRange]} must be between ${min} and ${max}.` };
  }

  const nextRuns: string[] = [];
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (let i = 0; i < CRON_SEARCH_DAYS && nextRuns.length < 5; i++, day.setDate(day.getDate() + 1)) {
    if (!matchCronField(monExpr, day.getMonth() + 1, 1, 12)) continue;
    const domMatches = matchCronField(domExpr, day.getDate(), 1, 31);
    // Sunday is both 0 and 7.
    const dowMatches =
      matchCronField(dowExpr, day.getDay(), 0, 6) || (day.getDay() === 0 && matchCronField(dowExpr, 7, 0, 7) && !dowExpr.startsWith("*"));
    // Like cron: when both day fields are restricted, either one is enough.
    const eitherDay = !domExpr.startsWith("*") && !dowExpr.startsWith("*");
    if (eitherDay ? !domMatches && !dowMatches : !domMatches || !dowMatches) continue;

    for (let minute = 0; minute < 24 * 60 && nextRuns.length < 5; minute++) {
      const h = Math.floor(minute / 60);
      const m = minute % 60;
      if (!matchCronField(hourExpr, h, 0, 23) || !matchCronField(minExpr, m, 0, 59)) continue;
      const run = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m);
      // Skips past times today, and clock times that don't exist when summer time starts.
      if (run > now && run.getHours() === h) nextRuns.push(run.toLocaleString());
    }
  }

  const summary = `Minute (${minExpr}) · Hour (${hourExpr}) · Day (${domExpr}) · Month (${monExpr}) · Weekday (${dowExpr})`;
  return { valid: true, summary, nextRuns };
}

export function parseSemver(version: string): {
  valid: boolean;
  major?: number;
  minor?: number;
  patch?: number;
  prerelease?: string;
  build?: string;
  nextMajor?: string;
  nextMinor?: string;
  nextPatch?: string;
} {
  const m = version.trim().match(/^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+([0-9A-Za-z.-]+))?$/);
  if (!m) return { valid: false };
  const major = Number(m[1]);
  const minor = Number(m[2]);
  const patch = Number(m[3]);
  return {
    valid: true,
    major,
    minor,
    patch,
    prerelease: m[4] || undefined,
    build: m[5] || undefined,
    nextMajor: `${major + 1}.0.0`,
    nextMinor: `${major}.${minor + 1}.0`,
    nextPatch: `${major}.${minor}.${patch + 1}`,
  };
}

export function parseGithubUrl(rawUrl: string): {
  valid: boolean;
  owner?: string;
  repo?: string;
  branch?: string;
  filePath?: string;
  cloneHttps?: string;
  cloneSsh?: string;
  rawUrl?: string;
  zipUrl?: string;
} {
  try {
    const u = new URL(rawUrl.trim());
    if (!/github\.com$/i.test(u.hostname)) return { valid: false };
    const segs = u.pathname.split("/").filter(Boolean);
    if (segs.length < 2) return { valid: false };
    const [owner, rawRepo, mode, branch, ...rest] = segs;
    const repo = rawRepo.replace(/\.git$/, "");
    const filePath = rest.join("/");
    const resolvedBranch = branch || "main";
    return {
      valid: true,
      owner,
      repo,
      branch: branch || undefined,
      filePath: filePath || undefined,
      cloneHttps: `https://github.com/${owner}/${repo}.git`,
      cloneSsh: `git@github.com:${owner}/${repo}.git`,
      rawUrl:
        mode === "blob" && branch && filePath
          ? `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${filePath}`
          : undefined,
      zipUrl: `https://github.com/${owner}/${repo}/archive/refs/heads/${resolvedBranch}.zip`,
    };
  } catch {
    return { valid: false };
  }
}

export const GITIGNORE_TEMPLATES: Record<string, string> = {
  "Node.js": "node_modules/\nnpm-debug.log*\nyarn-debug.log*\npnpm-debug.log*\n.env\n.env.local\ndist/\n",
  "Next.js": ".next/\nout/\nnext-env.d.ts\n",
  Python: "__pycache__/\n*.py[cod]\n.venv/\nvenv/\n.pytest_cache/\n*.egg-info/\n",
  Go: "bin/\n*.exe\n*.test\n*.out\nvendor/\n",
  Rust: "target/\n**/*.rs.bk\n",
  "macOS / Windows": ".DS_Store\nThumbs.db\ndesktop.ini\n",
  "VS Code / JetBrains": ".vscode/*\n!.vscode/extensions.json\n.idea/\n*.iml\n",
};

export function buildGitignore(selected: string[]): string {
  return selected
    .filter((k) => k in GITIGNORE_TEMPLATES)
    .map((k) => `# --- ${k} ---\n${GITIGNORE_TEMPLATES[k]}`)
    .join("\n");
}
