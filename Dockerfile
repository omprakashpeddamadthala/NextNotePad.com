# syntax=docker/dockerfile:1

ARG NODE_IMAGE=node:22-bookworm-slim

#
# ---- deps: install dependencies ----
#
FROM ${NODE_IMAGE} AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# --ignore-scripts: this layer only has the manifest files (kept separate from the source copy
# below so it's cached independently), but `postinstall` runs `prisma generate`, which needs
# prisma/schema.prisma — that doesn't exist here yet. The `builder` stage below runs it
# explicitly instead, once the full source has been copied in.
RUN npm ci --ignore-scripts

#
# ---- builder: generate the Prisma client and build the Next.js app ----
#
FROM ${NODE_IMAGE} AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# A placeholder: generating the client and building never connect to a database.
ENV DATABASE_URL="postgresql://build:build@localhost:5432/build"
RUN npx prisma generate
RUN NODE_OPTIONS="--max-old-space-size=4096" npm run build

#
# ---- runner: the production image ----
#
FROM ${NODE_IMAGE} AS runner
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --system --gid 1001 nodejs \
    && useradd --system --uid 1001 --gid nodejs nextjs

ENV NODE_ENV=production
ENV PORT=3000
# No database address or secret here: this image is public. The server passes in DATABASE_URL,
# JWT_SECRET and the Google values, and the app stops at start when a required one is missing.

# Full node_modules, including the `prisma` CLI.
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/src/generated ./src/generated
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/prisma.config.ts ./prisma.config.ts
COPY --from=builder /app/next.config.ts ./next.config.ts
COPY --from=builder /app/package.json ./package.json

RUN chown -R nextjs:nodejs /app/.next /app/node_modules/@prisma/engines
USER nextjs

EXPOSE 3000

CMD ["npm", "start"]
