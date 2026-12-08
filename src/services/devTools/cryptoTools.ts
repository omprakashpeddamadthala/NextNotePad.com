import { v4 as uuidv4 } from "uuid";

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64UrlToString(segment: string): string {
  const padded = segment.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(segment.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder("utf-8").decode(bytes);
}

export interface DecodedJwtResult {
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  signature: string;
  expired: boolean | null;
  expiresAtIso: string | null;
}

export function decodeJwtDetailed(token: string): DecodedJwtResult {
  const parts = token.trim().split(".");
  if (parts.length !== 3) throw new Error("JWT must have 3 dot-separated segments (header.payload.signature).");
  const header = JSON.parse(fromBase64UrlToString(parts[0])) as Record<string, unknown>;
  const payload = JSON.parse(fromBase64UrlToString(parts[1])) as Record<string, unknown>;
  const exp = typeof payload.exp === "number" ? payload.exp : null;
  const expired = exp !== null ? Date.now() > exp * 1000 : null;
  const expiresAtIso = exp !== null ? new Date(exp * 1000).toISOString() : null;
  return {
    header,
    payload,
    signature: parts[2],
    expired,
    expiresAtIso,
  };
}

export async function signHsJwt(
  payloadJson: string,
  secret: string,
  alg: "HS256" | "HS384" | "HS512" = "HS256",
): Promise<string> {
  const payload: unknown = JSON.parse(payloadJson);
  const hashName = alg === "HS256" ? "SHA-256" : alg === "HS384" ? "SHA-384" : "SHA-512";
  const enc = new TextEncoder();
  const headerB64 = toBase64Url(enc.encode(JSON.stringify({ alg, typ: "JWT" })));
  const payloadB64 = toBase64Url(enc.encode(JSON.stringify(payload)));
  const signingInput = `${headerB64}.${payloadB64}`;

  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: hashName },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(signingInput));
  return `${signingInput}.${toBase64Url(new Uint8Array(sig))}`;
}

export async function computeHmacHex(
  message: string,
  secret: string,
  alg: "SHA-256" | "SHA-384" | "SHA-512" | "SHA-1" = "SHA-256",
): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: alg },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Generates an RFC 9562 time-ordered UUID v7.
 */
export function generateUuidV7(): string {
  const now = Date.now();
  const hi = Math.floor(now / 0x10000);
  const lo = now % 0x10000;
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[0] = (hi >>> 24) & 0xff;
  bytes[1] = (hi >>> 16) & 0xff;
  bytes[2] = (hi >>> 8) & 0xff;
  bytes[3] = hi & 0xff;
  bytes[4] = (lo >>> 8) & 0xff;
  bytes[5] = lo & 0xff;
  bytes[6] = (bytes[6] & 0x0f) | 0x70;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function generateUuidBatch(count: number, version: "v4" | "v7" = "v4"): string[] {
  const safe = Math.max(1, Math.min(100, Math.floor(count)));
  return Array.from({ length: safe }, () => (version === "v7" ? generateUuidV7() : uuidv4()));
}

const DEFAULT_NANOID_ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz-";

export function generateNanoIds(count: number, size = 21, alphabet = DEFAULT_NANOID_ALPHABET): string[] {
  const safeCount = Math.max(1, Math.min(50, Math.floor(count)));
  const safeSize = Math.max(4, Math.min(64, Math.floor(size)));
  const chars = alphabet.length >= 2 ? alphabet : DEFAULT_NANOID_ALPHABET;
  return Array.from({ length: safeCount }, () => {
    const rnd = crypto.getRandomValues(new Uint8Array(safeSize));
    let out = "";
    for (let i = 0; i < safeSize; i++) {
      out += chars[rnd[i] % chars.length];
    }
    return out;
  });
}

export function generateSecretKeys(byteLength: 16 | 32 | 64, format: "hex" | "base64" | "base64url", count = 3): string[] {
  return Array.from({ length: count }, () => {
    const bytes = crypto.getRandomValues(new Uint8Array(byteLength));
    if (format === "hex") {
      return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    }
    if (format === "base64url") return toBase64Url(bytes);
    let bin = "";
    bytes.forEach((b) => (bin += String.fromCharCode(b)));
    return btoa(bin);
  });
}

const BASE32_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function decodeBase32Bytes(secret: string): Uint8Array {
  const clean = secret.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let val = 0;
  const out: number[] = [];
  for (const ch of clean) {
    const idx = BASE32_CHARS.indexOf(ch);
    if (idx === -1) continue;
    val = (val << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((val >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Uint8Array.from(out);
}

export async function generateTotpCode(
  base32Secret: string,
  timestampMs = Date.now(),
  periodSeconds = 30,
  digits = 6,
): Promise<{ code: string; remainingSeconds: number }> {
  const keyBytes = decodeBase32Bytes(base32Secret);
  if (keyBytes.length === 0) throw new Error("Enter a valid Base32 secret (e.g. JBSWY3DPEHPK3PXP).");
  const counter = Math.floor(timestampMs / 1000 / periodSeconds);
  const remainingSeconds = periodSeconds - (Math.floor(timestampMs / 1000) % periodSeconds);

  const counterBuf = new ArrayBuffer(8);
  const view = new DataView(counterBuf);
  view.setUint32(0, Math.floor(counter / 0x100000000));
  view.setUint32(4, counter >>> 0);

  const key = await crypto.subtle.importKey(
    "raw",
    Uint8Array.from(keyBytes),
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["sign"],
  );
  const hmac = new Uint8Array(await crypto.subtle.sign("HMAC", key, counterBuf));
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binCode =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  const code = String(binCode % 10 ** digits).padStart(digits, "0");
  return { code, remainingSeconds };
}

function arrayBufferToPem(buf: ArrayBuffer, label: "PUBLIC KEY" | "PRIVATE KEY"): string {
  const bytes = new Uint8Array(buf);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  const b64 = btoa(bin).match(/.{1,64}/g)?.join("\n") ?? "";
  return `-----BEGIN ${label}-----\n${b64}\n-----END ${label}-----`;
}

export async function generateWebCryptoKeyPair(
  algo: "RSA-2048" | "ECDSA-P256",
): Promise<{ publicKeyPem: string; privateKeyPem: string; publicJwk: string }> {
  const pair =
    algo === "RSA-2048"
      ? await crypto.subtle.generateKey(
          {
            name: "RSA-PSS",
            modulusLength: 2048,
            publicExponent: new Uint8Array([1, 0, 1]),
            hash: "SHA-256",
          },
          true,
          ["sign", "verify"],
        )
      : await crypto.subtle.generateKey(
          { name: "ECDSA", namedCurve: "P-256" },
          true,
          ["sign", "verify"],
        );

  const [spki, pkcs8, jwk] = await Promise.all([
    crypto.subtle.exportKey("spki", pair.publicKey),
    crypto.subtle.exportKey("pkcs8", pair.privateKey),
    crypto.subtle.exportKey("jwk", pair.publicKey),
  ]);

  return {
    publicKeyPem: arrayBufferToPem(spki, "PUBLIC KEY"),
    privateKeyPem: arrayBufferToPem(pkcs8, "PRIVATE KEY"),
    publicJwk: JSON.stringify(jwk, null, 2),
  };
}

export function chmodToSymbolic(octal: string): {
  symbolic: string;
  owner: { r: boolean; w: boolean; x: boolean };
  group: { r: boolean; w: boolean; x: boolean };
  other: { r: boolean; w: boolean; x: boolean };
} {
  const clean = octal.trim().padStart(3, "0").slice(-3);
  if (!/^[0-7]{3}$/.test(clean)) throw new Error("Enter a 3-digit octal permission like 755 or 644.");
  const parseDigit = (d: number) => ({
    r: Boolean(d & 4),
    w: Boolean(d & 2),
    x: Boolean(d & 1),
  });
  const owner = parseDigit(Number(clean[0]));
  const group = parseDigit(Number(clean[1]));
  const other = parseDigit(Number(clean[2]));
  const fmt = (p: { r: boolean; w: boolean; x: boolean }) =>
    `${p.r ? "r" : "-"}${p.w ? "w" : "-"}${p.x ? "x" : "-"}`;
  return {
    symbolic: `${fmt(owner)}${fmt(group)}${fmt(other)}`,
    owner,
    group,
    other,
  };
}
