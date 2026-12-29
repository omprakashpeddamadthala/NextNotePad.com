"use client";

import { useEffect, useMemo, useState } from "react";
import { Copy, FilePlus2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { generateMockData, queryJsonPath } from "@/services/devTools/jsonTools";
import {
  buildGitignore,
  GITIGNORE_TEMPLATES,
  inspectAndCleanUrl,
  parseGithubUrl,
  parseSemver,
} from "@/services/devTools/networkGitTools";
import { generateClampCss, parseHexColor, wcagContrastRatio } from "@/services/devTools/designTools";
import {
  GIT_COMMANDS_REF,
  HTTP_HEADERS_REF,
  HTTP_STATUS_CODES,
  MIME_TYPES,
} from "@/services/devTools/referenceData";
import { caseConverters } from "@/services/textTools/textTools";
import { copyToClipboard, openOutputAsNewTab } from "./editorBridge";
import { useKeptState } from "./useKeptState";

export function JsonPathPanel() {
  const [jsonInput, setJsonInput] = useKeptState("jsonpath.jsonInput", 
    '{\n  "store": {\n    "books": [\n      { "title": "Clean Code", "price": 32 },\n      { "title": "Pragmatic Programmer", "price": 40 }\n    ]\n  }\n}',
  );
  const [expr, setExpr] = useKeptState("jsonpath.expr", "$.store.books[*].title");

  const result = useMemo(() => {
    try {
      return { ok: true as const, value: queryJsonPath(jsonInput, expr) };
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : "Query error" };
    }
  }, [jsonInput, expr]);

  return (
    <div className="space-y-4">
      <div className="space-y-1 max-w-md">
        <Label className="text-xs">JSONPath Expression</Label>
        <Input value={expr} onChange={(e) => setExpr(e.target.value)} className="font-mono text-xs" />
      </div>
      <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label className="text-xs">JSON Input</Label>
          <Textarea value={jsonInput} onChange={(e) => setJsonInput(e.target.value)} className="min-h-56 font-mono text-xs" />
        </div>
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <Label className="text-xs">Matched Result</Label>
            {result.ok && (
              <Button type="button" size="sm" variant="ghost" onClick={() => void copyToClipboard(result.value, "Result")} className="h-6 gap-1 text-[11px] cursor-pointer">
                <Copy className="size-3" /> Copy
              </Button>
            )}
          </div>
          <Textarea readOnly value={result.ok ? result.value : result.error} className="min-h-56 font-mono text-xs bg-muted/35" />
        </div>
      </div>
    </div>
  );
}

export function MockDataPanel() {
  const [count, setCount] = useState(5);
  const [format, setFormat] = useState<"json" | "csv" | "sql" | "typescript">("json");
  const output = useMemo(() => generateMockData(count, format), [count, format]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {(["json", "csv", "sql", "typescript"] as const).map((fmt) => (
          <Button key={fmt} type="button" size="sm" variant={format === fmt ? "default" : "outline"} onClick={() => setFormat(fmt)} className="h-7 text-xs uppercase cursor-pointer">
            {fmt}
          </Button>
        ))}
        <Input
          type="number"
          min={1}
          max={50}
          value={count}
          onChange={(e) => setCount(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
          className="h-7 w-20 font-mono text-xs"
          aria-label="Row count"
        />
        <Button type="button" size="sm" variant="ghost" onClick={() => void copyToClipboard(output, "Mock data")} className="h-7 gap-1 text-xs cursor-pointer">
          <Copy className="size-3" /> Copy
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => void openOutputAsNewTab(`mock-users.${format === "typescript" ? "ts" : format}`, output)} className="in-data-standalone:hidden h-7 gap-1 text-xs cursor-pointer">
          <FilePlus2 className="size-3" /> New Tab
        </Button>
      </div>
      <Textarea readOnly value={output} className="min-h-60 font-mono text-xs bg-muted/35" />
    </div>
  );
}

export function NumberBasePanel() {
  const [raw, setRaw] = useKeptState("base.raw", "255");
  const [fromBase, setFromBase] = useKeptState("base.fromBase", 10);

  const values = useMemo(() => {
    const clean = raw.trim();
    if (!clean) return null;
    try {
      const n = parseInt(clean, fromBase);
      if (Number.isNaN(n)) return null;
      return {
        bin: n.toString(2),
        oct: n.toString(8),
        dec: n.toString(10),
        hex: n.toString(16).toUpperCase(),
        base36: n.toString(36).toUpperCase(),
      };
    } catch {
      return null;
    }
  }, [raw, fromBase]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1 flex-1 min-w-44 max-w-sm">
          <Label className="text-xs">Input Value</Label>
          <Input value={raw} onChange={(e) => setRaw(e.target.value)} className="font-mono text-xs" />
        </div>
        <div className="flex gap-1">
          {[
            [2, "Bin"],
            [8, "Oct"],
            [10, "Dec"],
            [16, "Hex"],
          ].map(([b, label]) => (
            <Button key={label} type="button" size="sm" variant={fromBase === b ? "default" : "outline"} onClick={() => setFromBase(b as number)} className="h-9 text-xs cursor-pointer">
              {label}
            </Button>
          ))}
        </div>
      </div>

      {values ? (
        <div className="grid grid-cols-1 @xl:grid-cols-2 gap-2.5 text-xs">
          {[
            ["Decimal (10)", values.dec],
            ["Hexadecimal (16)", values.hex],
            ["Binary (2)", values.bin],
            ["Octal (8)", values.oct],
            ["Base 36", values.base36],
          ].map(([k, v]) => (
            <div key={k} className="rounded-lg border bg-background p-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] text-muted-foreground">{k}</div>
                <div className="font-mono font-semibold break-all">{v}</div>
              </div>
              <Button type="button" size="sm" variant="ghost" onClick={() => void copyToClipboard(v, k)} className="h-6 px-2 shrink-0 cursor-pointer">
                <Copy className="size-3" />
              </Button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-destructive">Enter a valid integer for base {fromBase}.</p>
      )}
    </div>
  );
}

export function UrlInspectorPanel() {
  const [urlInput, setUrlInput] = useKeptState("url.urlInput", 
    "https://nextnotepad.com/features?utm_source=twitter&utm_medium=social&ref_=nav&tab=diff#compare",
  );
  const info = useMemo(() => inspectAndCleanUrl(urlInput), [urlInput]);

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <Label className="text-xs">URL</Label>
        <Input value={urlInput} onChange={(e) => setUrlInput(e.target.value)} className="font-mono text-xs" />
      </div>

      {info.valid ? (
        <div className="space-y-3">
          <div className="rounded-lg border bg-muted/25 p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold">
                Cleaned URL ({info.removedCount ?? 0} tracking params removed)
              </span>
              <Button type="button" size="sm" variant="ghost" onClick={() => void copyToClipboard(info.cleanedUrl!, "Cleaned URL")} className="h-6 gap-1 text-[11px] cursor-pointer">
                <Copy className="size-3" /> Copy Clean URL
              </Button>
            </div>
            <p className="font-mono text-xs break-all text-primary">{info.cleanedUrl}</p>
          </div>

          <div className="grid grid-cols-2 @xl:grid-cols-4 gap-2 text-xs">
            {[
              ["Protocol", info.protocol ?? ""],
              ["Host", info.host ?? ""],
              ["Pathname", info.pathname ?? ""],
              ["Hash", info.hash || "—"],
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg border bg-background p-2.5">
                <div className="text-[10px] text-muted-foreground">{k}</div>
                <div className="font-mono font-medium truncate">{v}</div>
              </div>
            ))}
          </div>

          {info.params.length > 0 && (
            <div className="rounded-lg border overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-muted/50 text-left text-[11px] uppercase text-muted-foreground">
                  <tr>
                    <th className="px-3 py-1.5">Query Key</th>
                    <th className="px-3 py-1.5">Decoded Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y font-mono">
                  {info.params.map((p, idx) => (
                    <tr key={`${p.key}-${idx}`}>
                      <td className="px-3 py-1.5 font-semibold">{p.key}</td>
                      <td className="px-3 py-1.5 break-all">{p.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <p className="text-xs text-destructive">{info.error}</p>
      )}
    </div>
  );
}

export function BrowserUaInspectorPanel() {
  const [info] = useState(() => {
    if (typeof window === "undefined") return [];
    return [
      ["User-Agent", navigator.userAgent],
      ["Language(s)", navigator.languages?.join(", ") || navigator.language],
      ["Platform", navigator.platform || "Unknown"],
      ["Viewport", `${window.innerWidth} × ${window.innerHeight}`],
      ["Screen", `${window.screen.width} × ${window.screen.height} (${window.devicePixelRatio}x DPR)`],
      ["Timezone", Intl.DateTimeFormat().resolvedOptions().timeZone],
      ["Online / WebCrypto", `${navigator.onLine ? "Online" : "Offline"} · ${Boolean(window.crypto?.subtle) ? "WebCrypto Ready" : "No WebCrypto"}`],
    ];
  });

  return (
    <div className="grid grid-cols-1 @xl:grid-cols-2 gap-2.5 text-xs">
      {info.map(([k, v]) => (
        <div key={k} className="rounded-lg border bg-muted/25 p-3 space-y-1">
          <div className="text-[10px] text-muted-foreground uppercase tracking-wider">{k}</div>
          <div className="font-mono break-all">{v}</div>
        </div>
      ))}
    </div>
  );
}

export function GitignorePanel() {
  const [selected, setSelected] = useKeptState<string[]>("gitignore.selected", ["Node.js", "Next.js", "macOS / Windows"]);
  const output = useMemo(() => buildGitignore(selected), [selected]);

  function toggle(key: string) {
    setSelected((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {Object.keys(GITIGNORE_TEMPLATES).map((key) => (
          <Button
            key={key}
            type="button"
            size="sm"
            variant={selected.includes(key) ? "default" : "outline"}
            onClick={() => toggle(key)}
            className="h-7 text-xs cursor-pointer"
          >
            {key}
          </Button>
        ))}
      </div>
      <div className="space-y-1.5">
        <div className="flex justify-end gap-1">
          <Button type="button" size="sm" variant="ghost" onClick={() => void copyToClipboard(output, ".gitignore")} className="h-6 gap-1 text-[11px] cursor-pointer">
            <Copy className="size-3" /> Copy
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => void openOutputAsNewTab(".gitignore", output)} className="in-data-standalone:hidden h-6 gap-1 text-[11px] cursor-pointer">
            <FilePlus2 className="size-3" /> New Tab
          </Button>
        </div>
        <Textarea readOnly value={output} className="min-h-52 font-mono text-xs bg-muted/35" />
      </div>
    </div>
  );
}

export function CommitBranchPanel() {
  const [type, setType] = useKeptState("commit.type", "feat");
  const [scope, setScope] = useKeptState("commit.scope", "devtools");
  const [summary, setSummary] = useKeptState("commit.summary", "Add interactive developer toolkit hub");
  const [breaking, setBreaking] = useKeptState("commit.breaking", false);

  const commitMsg = `${type}${scope.trim() ? `(${scope.trim()})` : ""}${breaking ? "!" : ""}: ${summary.trim()}`;
  const branchName = `${type}/${caseConverters.kebab(summary || "update")}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {["feat", "fix", "chore", "docs", "refactor", "test", "perf"].map((t) => (
          <Button key={t} type="button" size="sm" variant={type === t ? "default" : "outline"} onClick={() => setType(t)} className="h-7 text-xs cursor-pointer">
            {t}
          </Button>
        ))}
      </div>
      <div className="grid grid-cols-1 @xl:grid-cols-3 gap-2">
        <div className="space-y-1">
          <Label className="text-xs">Scope (optional)</Label>
          <Input value={scope} onChange={(e) => setScope(e.target.value)} className="text-xs" />
        </div>
        <div className="@xl:col-span-2 space-y-1">
          <Label className="text-xs">Summary</Label>
          <Input value={summary} onChange={(e) => setSummary(e.target.value)} className="text-xs" />
        </div>
      </div>
      <label className="flex items-center gap-2 text-xs cursor-pointer">
        <input type="checkbox" checked={breaking} onChange={(e) => setBreaking(e.target.checked)} />
        Breaking change (!)
      </label>
      <div className="space-y-2">
        {[
          ["Conventional Commit", commitMsg],
          ["Git Branch Name", branchName],
        ].map(([label, val]) => (
          <div key={label} className="flex items-center justify-between gap-2 rounded-lg border bg-muted/25 px-3 py-2">
            <div className="min-w-0">
              <div className="text-[10px] text-muted-foreground">{label}</div>
              <div className="font-mono text-xs font-semibold truncate">{val}</div>
            </div>
            <Button type="button" size="sm" variant="ghost" onClick={() => void copyToClipboard(val, label)} className="h-6 gap-1 text-[11px] shrink-0 cursor-pointer">
              <Copy className="size-3" /> Copy
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SemverGithubPanel() {
  const [ver, setVer] = useKeptState("semver.ver", "1.4.2-beta.1");
  const [ghUrl, setGhUrl] = useKeptState("semver.ghUrl", "https://github.com/vercel/next.js/blob/canary/package.json");

  const semver = useMemo(() => parseSemver(ver), [ver]);
  const gh = useMemo(() => parseGithubUrl(ghUrl), [ghUrl]);

  return (
    <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-5">
      <div className="space-y-3 rounded-xl border p-4 bg-muted/15">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">SemVer Parser</h4>
        <Input value={ver} onChange={(e) => setVer(e.target.value)} className="font-mono text-xs" />
        {semver.valid ? (
          <div className="space-y-2 text-xs font-mono">
            <div>Major: {semver.major} · Minor: {semver.minor} · Patch: {semver.patch}</div>
            {semver.prerelease && <div>Pre-release: {semver.prerelease}</div>}
            <div className="flex flex-wrap gap-1.5 pt-1">
              <Button type="button" size="sm" variant="outline" onClick={() => setVer(semver.nextPatch!)} className="h-7 text-xs cursor-pointer">
                Patch → {semver.nextPatch}
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setVer(semver.nextMinor!)} className="h-7 text-xs cursor-pointer">
                Minor → {semver.nextMinor}
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setVer(semver.nextMajor!)} className="h-7 text-xs cursor-pointer">
                Major → {semver.nextMajor}
              </Button>
            </div>
          </div>
        ) : (
          <p className="text-xs text-destructive">Invalid SemVer string.</p>
        )}
      </div>

      <div className="space-y-3 rounded-xl border p-4 bg-muted/15">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">GitHub URL Parser</h4>
        <Input value={ghUrl} onChange={(e) => setGhUrl(e.target.value)} className="font-mono text-xs" />
        {gh.valid ? (
          <div className="space-y-1.5 text-xs font-mono">
            <div>Owner: {gh.owner} · Repo: {gh.repo}</div>
            <div className="truncate">HTTPS: {gh.cloneHttps}</div>
            <div className="truncate">SSH: {gh.cloneSsh}</div>
            {gh.rawUrl && <div className="truncate text-primary">Raw: {gh.rawUrl}</div>}
          </div>
        ) : (
          <p className="text-xs text-destructive">Enter a valid github.com repository or file URL.</p>
        )}
      </div>
    </div>
  );
}

export function ColorContrastPanel() {
  const [fg, setFg] = useKeptState("contrast.fg", "#1E1F22");
  const [bg, setBg] = useKeptState("contrast.bg", "#FFFFFF");

  const parsedFg = useMemo(() => parseHexColor(fg), [fg]);
  const contrast = useMemo(() => wcagContrastRatio(fg, bg), [fg, bg]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 @xl:grid-cols-2 gap-4">
        <div className="space-y-2 rounded-xl border p-3.5 bg-muted/15">
          <Label className="text-xs">Foreground / Primary Color</Label>
          <div className="flex items-center gap-2">
            <input type="color" value={parsedFg?.hex ?? "#1E1F22"} onChange={(e) => setFg(e.target.value)} className="size-9 rounded border cursor-pointer" />
            <Input value={fg} onChange={(e) => setFg(e.target.value)} className="font-mono text-xs" />
          </div>
          {parsedFg && (
            <div className="space-y-1 text-xs font-mono pt-1">
              <div>HEX: {parsedFg.hex}</div>
              <div>RGB: {parsedFg.rgb}</div>
              <div>HSL: {parsedFg.hsl}</div>
            </div>
          )}
        </div>

        <div className="space-y-2 rounded-xl border p-3.5 bg-muted/15">
          <Label className="text-xs">Background Color (WCAG Contrast)</Label>
          <div className="flex items-center gap-2">
            <input type="color" value={parseHexColor(bg)?.hex ?? "#FFFFFF"} onChange={(e) => setBg(e.target.value)} className="size-9 rounded border cursor-pointer" />
            <Input value={bg} onChange={(e) => setBg(e.target.value)} className="font-mono text-xs" />
          </div>
          {contrast && (
            <div className="space-y-2 pt-1">
              <div className="rounded-lg border p-3 text-center text-sm font-semibold" style={{ color: parsedFg?.hex ?? fg, backgroundColor: parseHexColor(bg)?.hex ?? bg }}>
                Preview Text — Contrast {contrast.ratio}:1
              </div>
              <div className="flex flex-wrap gap-1.5 text-[11px] font-mono">
                <span className={contrast.aaNormal ? "text-emerald-500" : "text-destructive"}>AA Normal: {contrast.aaNormal ? "PASS" : "FAIL"}</span>
                <span>·</span>
                <span className={contrast.aaaNormal ? "text-emerald-500" : "text-destructive"}>AAA Normal: {contrast.aaaNormal ? "PASS" : "FAIL"}</span>
                <span>·</span>
                <span className={contrast.aaLarge ? "text-emerald-500" : "text-destructive"}>AA Large: {contrast.aaLarge ? "PASS" : "FAIL"}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function CssUnitsClampPanel() {
  const [pxVal, setPxVal] = useKeptState("css.pxVal", 16);
  const [rootPx, setRootPx] = useKeptState("css.rootPx", 16);
  const [minPx, setMinPx] = useKeptState("css.minPx", 16);
  const [maxPx, setMaxPx] = useKeptState("css.maxPx", 32);

  const rem = (pxVal / (rootPx || 16)).toFixed(4).replace(/\.?0+$/, "");
  const clampExpr = generateClampCss(minPx, maxPx, 375, 1280, rootPx || 16);

  return (
    <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4">
      <div className="rounded-xl border p-4 space-y-3 bg-muted/15">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">px ⇄ rem / em</h4>
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label className="text-xs">Pixels (px)</Label>
            <Input type="number" value={pxVal} onChange={(e) => setPxVal(Number(e.target.value) || 0)} className="font-mono text-xs" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Root Size (px)</Label>
            <Input type="number" value={rootPx} onChange={(e) => setRootPx(Number(e.target.value) || 16)} className="font-mono text-xs" />
          </div>
        </div>
        <div className="rounded-lg border bg-background p-3 font-mono text-xs flex items-center justify-between">
          <span>{pxVal}px = {rem}rem</span>
          <Button type="button" size="sm" variant="ghost" onClick={() => void copyToClipboard(`${rem}rem`, "rem value")} className="h-6 text-[11px] cursor-pointer">
            <Copy className="size-3" /> Copy
          </Button>
        </div>
      </div>

      <div className="rounded-xl border p-4 space-y-3 bg-muted/15">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">CSS clamp() Fluid Generator</h4>
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label className="text-xs">Min Size (px @ 375px)</Label>
            <Input type="number" value={minPx} onChange={(e) => setMinPx(Number(e.target.value) || 0)} className="font-mono text-xs" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Max Size (px @ 1280px)</Label>
            <Input type="number" value={maxPx} onChange={(e) => setMaxPx(Number(e.target.value) || 0)} className="font-mono text-xs" />
          </div>
        </div>
        <div className="rounded-lg border bg-background p-3 font-mono text-xs flex items-center justify-between gap-2">
          <span className="truncate">{clampExpr}</span>
          <Button type="button" size="sm" variant="ghost" onClick={() => void copyToClipboard(clampExpr, "clamp()")} className="h-6 shrink-0 text-[11px] cursor-pointer">
            <Copy className="size-3" /> Copy
          </Button>
        </div>
      </div>
    </div>
  );
}

export function WebSandboxPanel() {
  const [html, setHtml] = useKeptState("sandbox.html", '<div class="card">\n  <h2>NextNotePad Sandbox</h2>\n  <p id="msg">Click the button below!</p>\n  <button id="btn">Click me</button>\n</div>');
  const [css, setCss] = useKeptState("sandbox.css", "body { font-family: system-ui; padding: 16px; }\n.card { border: 1px solid #cbd5e1; border-radius: 12px; padding: 16px; }\nbutton { background: #3574f0; color: white; border: 0; border-radius: 6px; padding: 6px 12px; cursor: pointer; }");
  const [js, setJs] = useKeptState("sandbox.js", 'document.getElementById("btn").addEventListener("click", () => {\n  document.getElementById("msg").textContent = "Runs safely in sandboxed iframe!";\n});');

  const srcDoc = `<!DOCTYPE html><html><head><style>${css}</style></head><body>${html}<script>${js}<\/script></body></html>`;

  return (
    <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4">
      <div className="space-y-2.5">
        <div className="space-y-1">
          <Label className="text-xs">HTML</Label>
          <Textarea value={html} onChange={(e) => setHtml(e.target.value)} className="min-h-24 font-mono text-xs" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">CSS</Label>
          <Textarea value={css} onChange={(e) => setCss(e.target.value)} className="min-h-24 font-mono text-xs" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">JavaScript</Label>
          <Textarea value={js} onChange={(e) => setJs(e.target.value)} className="min-h-24 font-mono text-xs" />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label className="text-xs">Live Preview</Label>
        <iframe
          title="HTML CSS JS Sandbox Preview"
          sandbox="allow-scripts"
          srcDoc={srcDoc}
          className="h-80 w-full rounded-xl border bg-white"
        />
      </div>
    </div>
  );
}

export function ReferenceDirectoryPanel({ toolId }: { toolId: string }) {
  const [query, setQuery] = useState("");
  const [lastKey, setLastKey] = useState<{ key: string; code: string; keyCode: number; mods: string } | null>(null);

  useEffect(() => {
    if (toolId !== "keyboard-inspector") return;
    const onKeyDown = (e: KeyboardEvent) => {
      const mods = [
        e.ctrlKey && "Ctrl",
        e.shiftKey && "Shift",
        e.altKey && "Alt",
        e.metaKey && "Meta",
      ]
        .filter(Boolean)
        .join(" + ");
      setLastKey({ key: e.key, code: e.code, keyCode: e.keyCode, mods: mods || "None" });
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toolId]);

  if (toolId === "keyboard-inspector") {
    return (
      <div className="rounded-xl border bg-muted/25 p-6 text-center space-y-3">
        <p className="text-xs text-muted-foreground">Press any key on your keyboard to inspect its DOM KeyboardEvent properties.</p>
        {lastKey ? (
          <div className="grid grid-cols-2 @xl:grid-cols-4 gap-2 max-w-xl mx-auto text-xs font-mono">
            <div className="rounded-lg border bg-background p-2.5"><div className="text-[10px] text-muted-foreground">event.key</div><div className="font-bold">{lastKey.key}</div></div>
            <div className="rounded-lg border bg-background p-2.5"><div className="text-[10px] text-muted-foreground">event.code</div><div className="font-bold">{lastKey.code}</div></div>
            <div className="rounded-lg border bg-background p-2.5"><div className="text-[10px] text-muted-foreground">keyCode</div><div className="font-bold">{lastKey.keyCode}</div></div>
            <div className="rounded-lg border bg-background p-2.5"><div className="text-[10px] text-muted-foreground">Modifiers</div><div className="font-bold">{lastKey.mods}</div></div>
          </div>
        ) : (
          <div className="text-sm font-medium">Waiting for keypress…</div>
        )}
      </div>
    );
  }

  const q = query.trim().toLowerCase();

  if (toolId === "ascii-table") {
    const rows = Array.from({ length: 95 }, (_, idx) => 32 + idx).filter((code) => {
      if (!q) return true;
      const ch = String.fromCharCode(code).toLowerCase();
      return String(code).includes(q) || code.toString(16).includes(q) || ch.includes(q);
    });
    return (
      <div className="space-y-3">
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter ASCII char, decimal, or hex…" className="max-w-sm text-xs" />
        <div className="max-h-80 overflow-y-auto rounded-lg border np-scrollbar">
          <table className="w-full text-xs font-mono">
            <thead className="bg-muted/50 sticky top-0 text-left text-[11px] uppercase text-muted-foreground">
              <tr>
                <th className="px-3 py-1.5">Dec</th>
                <th className="px-3 py-1.5">Hex</th>
                <th className="px-3 py-1.5">Oct</th>
                <th className="px-3 py-1.5">Bin</th>
                <th className="px-3 py-1.5">Char</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((code) => (
                <tr key={code}>
                  <td className="px-3 py-1">{code}</td>
                  <td className="px-3 py-1">0x{code.toString(16).toUpperCase()}</td>
                  <td className="px-3 py-1">{code.toString(8).padStart(3, "0")}</td>
                  <td className="px-3 py-1">{code.toString(2).padStart(8, "0")}</td>
                  <td className="px-3 py-1 font-bold">{code === 32 ? "SPACE" : String.fromCharCode(code)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter directory…" className="max-w-sm text-xs" />
      <div className="max-h-80 overflow-y-auto rounded-lg border divide-y np-scrollbar">
        {toolId === "http-status-codes" &&
          HTTP_STATUS_CODES.filter(
            (s) => !q || String(s.code).includes(q) || s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q),
          ).map((s) => (
            <div key={s.code} className="flex items-start justify-between gap-3 px-3 py-2 text-xs">
              <div>
                <span className="font-mono font-bold text-primary mr-2">{s.code}</span>
                <span className="font-semibold">{s.name}</span>
                <p className="text-muted-foreground mt-0.5">{s.description}</p>
              </div>
              <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] shrink-0">{s.category}</span>
            </div>
          ))}
        {toolId === "http-headers-ref" &&
          HTTP_HEADERS_REF.filter(
            (h) => !q || h.header.toLowerCase().includes(q) || h.description.toLowerCase().includes(q),
          ).map((h) => (
            <div key={h.header} className="flex items-start justify-between gap-3 px-3 py-2 text-xs">
              <div>
                <span className="font-mono font-semibold text-primary">{h.header}</span>
                <p className="text-muted-foreground mt-0.5">{h.description}</p>
              </div>
              <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] shrink-0">{h.side}</span>
            </div>
          ))}
        {toolId === "mime-types-lookup" &&
          MIME_TYPES.filter(
            (m) => !q || m.ext.toLowerCase().includes(q) || m.mime.toLowerCase().includes(q) || m.note.toLowerCase().includes(q),
          ).map((m) => (
            <div key={m.mime} className="flex items-center justify-between gap-3 px-3 py-2 text-xs">
              <div>
                <span className="font-mono font-semibold text-primary mr-2">{m.ext}</span>
                <span className="font-mono">{m.mime}</span>
                <span className="text-muted-foreground ml-2">— {m.note}</span>
              </div>
              <Button type="button" size="sm" variant="ghost" onClick={() => void copyToClipboard(m.mime, "MIME type")} className="h-6 px-2 cursor-pointer">
                <Copy className="size-3" />
              </Button>
            </div>
          ))}
        {toolId === "git-commands-ref" &&
          GIT_COMMANDS_REF.filter(
            (g) => !q || g.title.toLowerCase().includes(q) || g.command.toLowerCase().includes(q),
          ).map((g) => (
            <div key={g.title} className="flex items-center justify-between gap-3 px-3 py-2 text-xs">
              <div className="min-w-0">
                <div className="font-semibold">{g.title}</div>
                <div className="font-mono text-primary truncate mt-0.5">{g.command}</div>
                <div className="text-muted-foreground mt-0.5">{g.description}</div>
              </div>
              <Button type="button" size="sm" variant="ghost" onClick={() => void copyToClipboard(g.command, "Git command")} className="h-6 px-2 shrink-0 cursor-pointer">
                <Copy className="size-3" />
              </Button>
            </div>
          ))}
      </div>
    </div>
  );
}
