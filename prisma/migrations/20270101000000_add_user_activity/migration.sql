-- One row per signed-in user per day. Creates this table only.
CREATE TABLE IF NOT EXISTS "UserActivity" (
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "day" TEXT NOT NULL,
  "activeSeconds" INTEGER NOT NULL DEFAULT 0,
  "lastSeenAt" TIMESTAMP(3) NOT NULL,
  PRIMARY KEY ("userId", "day")
);
CREATE INDEX IF NOT EXISTS "UserActivity_day_idx" ON "UserActivity"("day");
CREATE INDEX IF NOT EXISTS "UserActivity_lastSeenAt_idx" ON "UserActivity"("lastSeenAt");
