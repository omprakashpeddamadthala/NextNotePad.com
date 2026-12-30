type Env = Record<string, string | undefined>;

/** The database address, under any of the names hosting providers use. */
export function databaseUrlFrom(env: Env): string | undefined {
  return env.DATABASE_URL || env.JDBC_DATABASE_URL || env.POSTGRES_URL || env.POSTGRESQL_URL;
}

/** What the live app can't run safely without, as lines for the server log. Never includes a value. */
export function missingSettings(env: Env): string[] {
  const missing: string[] = [];
  if (!databaseUrlFrom(env)) missing.push("DATABASE_URL is not set. It is the address and login of the PostgreSQL database.");
  if (!env.JWT_SECRET) {
    missing.push("JWT_SECRET is not set. It protects sign-ins. Make one with: openssl rand -base64 32");
  }
  return missing;
}
