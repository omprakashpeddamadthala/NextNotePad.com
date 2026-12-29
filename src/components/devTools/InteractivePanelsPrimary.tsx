"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { Copy, FilePlus2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  chmodToSymbolic,
  generateNanoIds,
  generateSecretKeys,
  generateTotpCode,
  generateUuidBatch,
  generateWebCryptoKeyPair,
} from "@/services/devTools/cryptoTools";
import { calculateIpv4Subnet } from "@/services/devTools/networkGitTools";
import { copyToClipboard, openOutputAsNewTab } from "./editorBridge";
import { useKeptState } from "./useKeptState";

export function SubnetCalculatorPanel() {
  const [cidr, setCidr] = useKeptState("subnet.cidr", "192.168.1.4/24");

  const info = useMemo(() => {
    try {
      return { ok: true as const, data: calculateIpv4Subnet(cidr) };
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : "Invalid CIDR" };
    }
  }, [cidr]);

  return (
    <div className="space-y-4">
      <div className="space-y-1.5 max-w-sm">
        <Label className="text-xs">IPv4 Address / CIDR Prefix</Label>
        <Input value={cidr} onChange={(e) => setCidr(e.target.value)} placeholder="10.0.0.1/24" className="font-mono text-xs" />
      </div>
      {info.ok ? (
        <div className="grid grid-cols-1 @xl:grid-cols-2 @2xl:grid-cols-3 gap-2.5 text-xs">
          {[
            ["Network Address", `${info.data.network}/${info.data.prefix}`],
            ["Broadcast Address", info.data.broadcast],
            ["Subnet Mask", info.data.netmask],
            ["Wildcard Mask", info.data.wildcard],
            ["Usable Host Range", `${info.data.firstHost} – ${info.data.lastHost}`],
            ["Usable / Total IPs", `${info.data.usableHosts.toLocaleString()} / ${info.data.totalAddresses.toLocaleString()}`],
            ["Binary IP", info.data.binaryIp],
          ].map(([label, val]) => (
            <div key={label} className="rounded-lg border bg-muted/30 p-3 space-y-1">
              <div className="text-[11px] text-muted-foreground">{label}</div>
              <div className="font-mono font-semibold text-foreground break-all">{val}</div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-destructive">{info.error}</p>
      )}
    </div>
  );
}

export function TimestampPanel() {
  const [nowSec, setNowSec] = useState(() => Math.floor(Date.now() / 1000));
  const [input, setInput] = useKeptState("timestamp.input", () => String(Math.floor(Date.now() / 1000)));

  useEffect(() => {
    const id = setInterval(() => setNowSec(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(id);
  }, []);

  const parsed = useMemo(() => {
    const raw = input.trim();
    if (!raw) return null;
    let date: Date;
    if (/^-?\d+$/.test(raw)) {
      const n = Number(raw);
      date = new Date(raw.length >= 13 ? n : n * 1000);
    } else {
      date = new Date(raw);
    }
    if (Number.isNaN(date.getTime())) return null;
    return {
      unixSec: Math.floor(date.getTime() / 1000),
      unixMs: date.getTime(),
      iso: date.toISOString(),
      utc: date.toUTCString(),
      local: date.toLocaleString(),
    };
  }, [input]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-muted/30 p-3">
        <div>
          <div className="text-[11px] text-muted-foreground">Current Unix Epoch (seconds)</div>
          <div className="font-mono text-lg font-bold tabular-nums">{nowSec}</div>
        </div>
        <div className="flex gap-1.5">
          <Button type="button" size="sm" variant="outline" onClick={() => setInput(String(nowSec))} className="h-7 text-xs cursor-pointer">
            Use Now
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => void copyToClipboard(String(nowSec), "Timestamp")} className="h-7 gap-1 text-xs cursor-pointer">
            <Copy className="size-3" /> Copy
          </Button>
        </div>
      </div>

      <div className="space-y-1 max-w-md">
        <Label className="text-xs">Unix Timestamp (s / ms) or ISO / Date String</Label>
        <Input value={input} onChange={(e) => setInput(e.target.value)} className="font-mono text-xs" />
      </div>

      {parsed ? (
        <div className="grid grid-cols-1 @xl:grid-cols-2 gap-2.5 text-xs">
          {[
            ["Unix (seconds)", String(parsed.unixSec)],
            ["Unix (milliseconds)", String(parsed.unixMs)],
            ["ISO 8601", parsed.iso],
            ["UTC", parsed.utc],
            ["Local Time", parsed.local],
          ].map(([k, v]) => (
            <div key={k} className="rounded-lg border bg-background p-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] text-muted-foreground">{k}</div>
                <div className="font-mono font-medium truncate">{v}</div>
              </div>
              <Button type="button" size="sm" variant="ghost" onClick={() => void copyToClipboard(v, k)} className="h-6 px-2 shrink-0 cursor-pointer">
                <Copy className="size-3" />
              </Button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-destructive">Enter a valid Unix timestamp or date string.</p>
      )}
    </div>
  );
}

export function UuidNanoIdPanel() {
  const [kind, setKind] = useState<"v4" | "v7" | "nanoid" | "secret">("v4");
  const [count, setCount] = useState(5);
  const [output, setOutput] = useState(() => generateUuidBatch(5, "v4").join("\n"));

  function regenerate(nextKind = kind, nextCount = count) {
    if (nextKind === "v4" || nextKind === "v7") {
      setOutput(generateUuidBatch(nextCount, nextKind).join("\n"));
    } else if (nextKind === "nanoid") {
      setOutput(generateNanoIds(nextCount, 21).join("\n"));
    } else {
      setOutput(generateSecretKeys(32, "base64url", nextCount).join("\n"));
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            ["v4", "UUID v4"],
            ["v7", "UUID v7 (Time-ordered)"],
            ["nanoid", "NanoID (21 chars)"],
            ["secret", "256-bit Secret Keys"],
          ] as const
        ).map(([id, label]) => (
          <Button
            key={id}
            type="button"
            size="sm"
            variant={kind === id ? "default" : "outline"}
            onClick={() => {
              setKind(id);
              regenerate(id, count);
            }}
            className="h-7 text-xs cursor-pointer"
          >
            {label}
          </Button>
        ))}
        <Input
          type="number"
          min={1}
          max={50}
          value={count}
          onChange={(e) => {
            const val = Math.max(1, Math.min(50, Number(e.target.value) || 1));
            setCount(val);
            regenerate(kind, val);
          }}
          className="h-7 w-20 font-mono text-xs"
          aria-label="Count"
        />
        <Button type="button" size="sm" variant="outline" onClick={() => regenerate()} className="h-7 gap-1 text-xs cursor-pointer">
          <RefreshCw className="size-3" /> Regenerate
        </Button>
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-end gap-1">
          <Button type="button" size="sm" variant="ghost" onClick={() => void copyToClipboard(output, "IDs")} className="h-6 gap-1 text-[11px] cursor-pointer">
            <Copy className="size-3" /> Copy All
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => void openOutputAsNewTab("generated-ids.txt", output)} className="in-data-standalone:hidden h-6 gap-1 text-[11px] cursor-pointer">
            <FilePlus2 className="size-3" /> New Tab
          </Button>
        </div>
        <Textarea readOnly value={output} className="min-h-48 font-mono text-xs bg-muted/35" />
      </div>
    </div>
  );
}

export function TotpPanel() {
  const [secret, setSecret] = useKeptState("totp.secret", "JBSWY3DPEHPK3PXP");
  const [tick, setTick] = useState(() => Date.now());
  const [totp, setTotp] = useState<{ code: string; remainingSeconds: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [qrUrl, setQrUrl] = useState<string | null>(null);

  useEffect(() => {
    const id = setInterval(() => setTick(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let active = true;
    generateTotpCode(secret, tick)
      .then((res) => {
        if (!active) return;
        setTotp(res);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setTotp(null);
        setError(err instanceof Error ? err.message : "Invalid secret");
      });
    return () => {
      active = false;
    };
  }, [secret, tick]);

  useEffect(() => {
    const clean = secret.toUpperCase().replace(/[^A-Z2-7]/g, "");
    if (!clean) return;
    const uri = `otpauth://totp/NextNotePad:user?secret=${clean}&issuer=NextNotePad`;
    let active = true;
    QRCode.toDataURL(uri, { width: 160, margin: 1 })
      .then((url) => {
        if (active) setQrUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [secret]);

  return (
    <div className="space-y-4">
      <div className="space-y-1 max-w-md">
        <Label className="text-xs">Base32 TOTP Secret</Label>
        <Input value={secret} onChange={(e) => setSecret(e.target.value)} className="font-mono text-xs" />
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
      {totp && (
        <div className="flex flex-wrap items-center gap-6 rounded-xl border bg-muted/30 p-4">
          <div className="space-y-1">
            <div className="text-xs text-muted-foreground">Live 6-Digit Code</div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-3xl font-bold tracking-widest text-primary">
                {totp.code.slice(0, 3)} {totp.code.slice(3)}
              </span>
              <Button type="button" size="sm" variant="outline" onClick={() => void copyToClipboard(totp.code, "TOTP code")} className="h-7 gap-1 text-xs cursor-pointer">
                <Copy className="size-3" /> Copy
              </Button>
            </div>
            <div className="text-xs text-muted-foreground">Refreshes in {totp.remainingSeconds}s</div>
          </div>
          {qrUrl && (
            <div className="rounded-lg border bg-white p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qrUrl} alt="TOTP setup QR" className="size-32 block" />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function KeyPairPanel() {
  const [algo, setAlgo] = useState<"ECDSA-P256" | "RSA-2048">("ECDSA-P256");
  const [keys, setKeys] = useState<{ algo: string; publicKeyPem: string; privateKeyPem: string; publicJwk: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function generate(nextAlgo = algo) {
    setBusy(true);
    try {
      const res = await generateWebCryptoKeyPair(nextAlgo);
      setKeys({ algo: nextAlgo, ...res });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {(["ECDSA-P256", "RSA-2048"] as const).map((a) => (
          <Button
            key={a}
            type="button"
            size="sm"
            variant={algo === a ? "default" : "outline"}
            onClick={() => setAlgo(a)}
            className="h-7 text-xs cursor-pointer"
          >
            {a}
          </Button>
        ))}
        <Button type="button" size="sm" disabled={busy} onClick={() => void generate()} className="h-7 text-xs cursor-pointer">
          {busy ? "Generating…" : "Generate Key Pair"}
        </Button>
      </div>
      {keys?.algo === algo && (
        <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-3">
          {[
            ["Public Key (PEM)", keys.publicKeyPem],
            ["Private Key (PKCS#8 PEM)", keys.privateKeyPem],
          ].map(([label, val]) => (
            <div key={label} className="space-y-1">
              <div className="flex items-center justify-between">
                <Label className="text-xs">{label}</Label>
                <Button type="button" size="sm" variant="ghost" onClick={() => void copyToClipboard(val, label)} className="h-6 gap-1 text-[11px] cursor-pointer">
                  <Copy className="size-3" /> Copy
                </Button>
              </div>
              <Textarea readOnly value={val} className="min-h-40 font-mono text-[11px] bg-muted/35" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ChmodPanel() {
  const [octal, setOctal] = useKeptState("chmod.octal", "755");
  const parsed = useMemo(() => {
    try {
      return { ok: true as const, data: chmodToSymbolic(octal) };
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : "Invalid octal" };
    }
  }, [octal]);

  function toggleBit(groupIdx: 0 | 1 | 2, bitValue: number) {
    const clean = octal.padStart(3, "0").slice(-3);
    const digits = clean.split("").map((d) => Number(d) || 0);
    digits[groupIdx] ^= bitValue;
    setOctal(digits.join(""));
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <div className="space-y-1">
          <Label className="text-xs">Octal Mode</Label>
          <Input value={octal} onChange={(e) => setOctal(e.target.value)} maxLength={3} className="w-24 font-mono text-sm" />
        </div>
        {parsed.ok && (
          <div className="space-y-1">
            <Label className="text-xs">Symbolic &amp; Command</Label>
            <div className="flex items-center gap-2 rounded-lg border bg-muted/30 px-3 py-2 font-mono text-xs">
              <span>{parsed.data.symbolic}</span>
              <span className="text-muted-foreground">·</span>
              <span className="text-primary font-semibold">chmod {octal.padStart(3, "0").slice(-3)} file</span>
            </div>
          </div>
        )}
      </div>

      {parsed.ok ? (
        <div className="grid grid-cols-3 gap-3 max-w-lg">
          {(
            [
              ["Owner", 0, parsed.data.owner],
              ["Group", 1, parsed.data.group],
              ["Other", 2, parsed.data.other],
            ] as const
          ).map(([title, idx, perms]) => (
            <div key={title} className="rounded-lg border bg-muted/20 p-3 space-y-2 text-xs">
              <div className="font-semibold">{title}</div>
              {(
                [
                  ["Read (4)", 4, perms.r],
                  ["Write (2)", 2, perms.w],
                  ["Execute (1)", 1, perms.x],
                ] as const
              ).map(([label, bit, checked]) => (
                <label key={label} className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={checked} onChange={() => toggleBit(idx, bit)} />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-destructive">{parsed.error}</p>
      )}
    </div>
  );
}
