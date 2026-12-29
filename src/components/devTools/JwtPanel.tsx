"use client";

import { useMemo, useState } from "react";
import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { decodeJwtDetailed, signHsJwt } from "@/services/devTools/cryptoTools";
import { copyToClipboard } from "./editorBridge";
import { useKeptState } from "./useKeptState";

const SAMPLE_JWT =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyXzEyMyIsIm5hbWUiOiJOZXh0Tm90ZVBhZCBEZXYiLCJpYXQiOjE3MzU2ODk2MDB9.demo-signature";

export function JwtPanel() {
  const [mode, setMode] = useKeptState<"decode" | "sign">("jwt.mode", "decode");
  const [token, setToken] = useKeptState("jwt.token", SAMPLE_JWT);
  const [payloadJson, setPayloadJson] = useKeptState("jwt.payloadJson", '{\n  "sub": "1234567890",\n  "name": "NextNotePad",\n  "role": "admin"\n}');
  const [secret, setSecret] = useKeptState("jwt.secret", "my-super-secret-key");
  const [alg, setAlg] = useKeptState<"HS256" | "HS384" | "HS512">("jwt.alg", "HS256");
  const [signed, setSigned] = useState<{ source: string; token: string } | null>(null);
  const [signError, setSignError] = useState<string | null>(null);

  // A signed token is only shown while it still matches the fields above it.
  const signSource = JSON.stringify([payloadJson, secret, alg]);
  const signedToken = signed?.source === signSource ? signed.token : "";

  const decoded = useMemo(() => {
    try {
      return { ok: true as const, data: decodeJwtDetailed(token) };
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : "Invalid JWT" };
    }
  }, [token]);

  async function handleSign() {
    setSignError(null);
    try {
      const jwt = await signHsJwt(payloadJson, secret, alg);
      setSigned({ source: signSource, token: jwt });
    } catch (err) {
      setSignError(err instanceof Error ? err.message : "Failed to sign JWT");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant={mode === "decode" ? "default" : "outline"}
          onClick={() => setMode("decode")}
          className="h-7 text-xs cursor-pointer"
        >
          Decode JWT
        </Button>
        <Button
          type="button"
          size="sm"
          variant={mode === "sign" ? "default" : "outline"}
          onClick={() => setMode("sign")}
          className="h-7 text-xs cursor-pointer"
        >
          Sign / Generate JWT
        </Button>
      </div>

      {mode === "decode" ? (
        <div className="space-y-3">
          <Textarea
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Paste JWT token…"
            className="min-h-24 font-mono text-xs"
          />
          {decoded.ok ? (
            <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">Header</span>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => void copyToClipboard(JSON.stringify(decoded.data.header, null, 2), "Header")}
                    className="h-6 text-[11px] cursor-pointer"
                  >
                    <Copy className="size-3" /> Copy
                  </Button>
                </div>
                <pre className="rounded-lg border bg-muted/35 p-3 font-mono text-xs overflow-auto max-h-48">
                  {JSON.stringify(decoded.data.header, null, 2)}
                </pre>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">
                    Payload{" "}
                    {decoded.data.expired !== null && (
                      <span className={decoded.data.expired ? "text-destructive" : "text-emerald-500"}>
                        ({decoded.data.expired ? "Expired" : "Active"})
                      </span>
                    )}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => void copyToClipboard(JSON.stringify(decoded.data.payload, null, 2), "Payload")}
                    className="h-6 text-[11px] cursor-pointer"
                  >
                    <Copy className="size-3" /> Copy
                  </Button>
                </div>
                <pre className="rounded-lg border bg-muted/35 p-3 font-mono text-xs overflow-auto max-h-48">
                  {JSON.stringify(decoded.data.payload, null, 2)}
                </pre>
              </div>
            </div>
          ) : (
            <p className="text-xs text-destructive">{decoded.error}</p>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-1 @xl:grid-cols-3 gap-2">
            <div className="@xl:col-span-2 space-y-1">
              <Label className="text-xs">HMAC Secret</Label>
              <Input value={secret} onChange={(e) => setSecret(e.target.value)} className="font-mono text-xs" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Algorithm</Label>
              <div className="flex gap-1">
                {(["HS256", "HS384", "HS512"] as const).map((a) => (
                  <Button
                    key={a}
                    type="button"
                    size="sm"
                    variant={alg === a ? "default" : "outline"}
                    onClick={() => setAlg(a)}
                    className="flex-1 h-9 text-xs cursor-pointer"
                  >
                    {a}
                  </Button>
                ))}
              </div>
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Payload JSON</Label>
            <Textarea value={payloadJson} onChange={(e) => setPayloadJson(e.target.value)} className="min-h-28 font-mono text-xs" />
          </div>
          <Button type="button" size="sm" onClick={() => void handleSign()} className="text-xs cursor-pointer">
            Sign JWT
          </Button>
          {signError && <p className="text-xs text-destructive">{signError}</p>}
          {signedToken && (
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <Label className="text-xs">Signed JWT</Label>
                <Button type="button" size="sm" variant="ghost" onClick={() => void copyToClipboard(signedToken, "JWT")} className="h-6 gap-1 text-[11px] cursor-pointer">
                  <Copy className="size-3" /> Copy
                </Button>
              </div>
              <Textarea readOnly value={signedToken} className="min-h-20 font-mono text-xs bg-muted/35" />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
