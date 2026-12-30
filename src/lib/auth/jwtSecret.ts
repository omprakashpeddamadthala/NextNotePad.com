/**
 * Resolves the HMAC key for a family of JWTs (session, unlock). The live app accepts only
 * JWT_SECRET: every other key can be guessed, which would let someone sign in as another user.
 * The fallbacks are for local development without a settings file.
 */
export function resolveJwtSecret(options: {
  name: string;
  derivedPrefix: string;
  fallback: string;
}): Uint8Array {
  const { name, derivedPrefix, fallback } = options;
  let secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(`JWT_SECRET is not set, so ${name} tokens can't be signed safely.`);
    }
    const dbPassword = process.env.DATABASE_PASSWORD;
    secret = dbPassword ? `${derivedPrefix}${dbPassword}` : fallback;
  }
  return new TextEncoder().encode(secret);
}
