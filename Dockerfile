FROM oven/bun:1.5.0-slim AS build

WORKDIR /app
COPY package.json bun.lock bunfig.toml ./
RUN bun install --frozen-lockfile --ignore-scripts
COPY . .
RUN test ! -d packages/compiler-experiment \
    && test -z "$(find node_modules -iname '*tsc-rs*' -print -quit)" \
    && bun run build

FROM oven/bun:1.5.0-slim AS runtime

WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
COPY --from=build --chown=bun:bun /app/.output ./.output
USER bun
EXPOSE 3000
CMD ["bun", ".output/server/index.mjs"]
