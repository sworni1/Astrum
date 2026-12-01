# Astrum

Monorepo for the Astrum shop: a Next.js storefront, an Express API gateway, a NestJS auth service and a mail worker, sharing one Prisma schema.

## Stack

- **Language / Runtime**: TypeScript 7 (`tsc`) with the TypeScript 6 compiler API aliased as `typescript` for eslint and ts-jest, Node 24
- **Framework**: Next.js 16 App Router (storefront), Express 5 (API gateway), NestJS 11 (auth service), Node worker (`apps/worker`, mail delivery)
- **Key dependencies**: Prisma 7 with `@prisma/adapter-pg`, React 19.3, Tailwind CSS 4, Zod 4, class-validator, ioredis (sessions), amqplib (events), nodemailer (mail)
- **Package manager**: pnpm 12.8.1 workspaces with Turborepo 2.11; Postgres 16, Redis 7, RabbitMQ 4 and Mailpit in Docker
- **Known pin**: `@nestjs/*` stays on 11.2.8 because NestJS 12 is ESM-only; Prisma stays on 7.10.1 because the `latest` tag is a release candidate. See `docs/adr/0002-toolchain-baseline.md`.

## Build approach

Tracer Bullet: every slice runs end to end through the storefront and the gateway. Before planning or advancing a slice, read [docs/scope/index.md](docs/scope/index.md).

## Commands

The day-to-day loop:

```bash
pnpm install                # install every workspace
pnpm dev                    # support containers, then turbo dev (3000, 3580, 4580, 5580)
pnpm quality-gate           # check-types, lint and test
pnpm db:generate            # after a fresh install or a schema change; checks fail without it
```

Before changing the environment, running the prod stack or looking for a per-package command, read [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md): it holds the full command, script and environment tables.

## Deployment topology

`docker-compose.prod.yml` + `Caddyfile` are the deployable shape; `docker-compose.yml` stays the dev-only support stack.

```
browser -> proxy:80/443 -> customer x2
customer -> proxy:3580  -> api x3 -> auth x1
api, auth -> redis:6379           (session:<sid>)
api, auth -> rabbitmq:5672 -> worker:5580 -> mailpit:8025
api, auth, worker -> db:5432
```

- Runtime configuration comes from `.env.prod` (template: `.env.prod.example`); service hostnames inside the network are `db`, `auth`, `api`, `worker`, `rabbitmq`, `redis`, `mailpit`, `proxy`. Every `docker:prod:*` script passes `--env-file .env.prod`, so a key added to `.env.prod.example` belongs in `.env.prod` too, otherwise the container gets the compose default.
- Only `proxy` (80/443) and `mailpit` (8025) publish host ports; `api:3580`, `auth:4580` and `worker:5580` are reachable inside the `astrum` network only. `migrate` is a one-shot service that runs before anything else starts.
- Replicas are discovered by Caddy through `dynamic a <service> <port>`; plain `reverse_proxy service:port` balances nothing. `GET /health` exists on customer, api, auth and worker and is the only probe URL.
- Two compose files, one meaning each: do not run `docker compose up` from the dev file expecting the prod topology. The prod stack shares the Postgres volume `astrum_astrum-db-data` with the dev container and publishes the same host port 8025, so it cannot run beside the dev stack. `docker:prod:up` stops the dev support containers first; never start them during it.
- See `docs/adr/0003-container-topology-and-load-balancing.md`. The worker queue and retry behaviour are described in [apps/worker/AGENTS.md](apps/worker/AGENTS.md).

## Rules

- Layout is fixed: `apps/*` are runnable services, `packages/*` are shared libraries. A shared package never imports from an app.
- The browser talks only to `apps/customer`; customer reaches the gateway through the `/api-gateway/*` rewrite; the gateway reaches auth. A new backend integration is proxied through `apps/api-astrum`.
- The session lives in the `__auth` HttpOnly cookie, written by customer `src/common/helpers/session.ts`, verified by the gateway middleware, and backed by one `session:<sid>` record in Redis that every replica reads. There is no Authorization header.
- Commits follow Conventional Commits with type and scope in English and subject in Russian; the allowed types are enforced in `commitlint.config.js`.
- React component files use PascalCase names, request logic lives in dedicated hooks, and code carries no comments unless the owner asks for them.
- Do not create git commits unless explicitly requested.
- `pre-commit` and `pre-push` are empty on purpose; run `pnpm quality-gate` manually before pushing. Hooks and formatting are described in [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).
- `typescript` in every `package.json` is an alias for `@typescript/typescript6`: tools that need a compiler API read it, while `tsc` comes from `@typescript/native` (TypeScript 7). Install both, never one.

## Where to go next

Read the matching file before changing that area:

| Area                                  | Read                                                        |
| ------------------------------------- | ----------------------------------------------------------- |
| Storefront                            | [apps/customer/AGENTS.md](apps/customer/AGENTS.md)          |
| API gateway                           | [apps/api-astrum/AGENTS.md](apps/api-astrum/AGENTS.md)      |
| Auth service                          | [apps/auth-astrum/AGENTS.md](apps/auth-astrum/AGENTS.md)    |
| Mail worker                           | [apps/worker/AGENTS.md](apps/worker/AGENTS.md)              |
| Database schema and Prisma client     | [packages/Astrum-db/AGENTS.md](packages/Astrum-db/AGENTS.md) |
| Running, environment, deployment      | [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)                  |
| Architecture decisions                | [docs/adr/](docs/adr/README.md)                             |

When editing any `AGENTS.md`, follow the `agents-md` skill.
