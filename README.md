# Caro 15x15 monorepo

This repository contains independently runnable frontend and backend workspaces,
plus a shared package for game rules, domain types, and API DTOs.

## Workspace layout

```text
apps/
  frontend/   Expo app for web and Android
  backend/    NestJS HTTP API
packages/
  shared/     Shared TypeScript types, DTOs, and Caro rules
```

The frontend and backend can be developed, typechecked, and built separately.
They use `@caro/shared` for contracts that must stay consistent across both.

## Install and run locally

From the repository root:

```powershell
pnpm install
docker compose up -d mongodb
```

Copy `apps/backend/.env.example` to `apps/backend/.env` and
`apps/frontend/.env.example` to `apps/frontend/.env` if those local files do not
already exist. The local API sample connects to the MongoDB container on port
`27018`; the frontend sample calls the API on port `3000`.

Run the backend and frontend in separate terminals:

```powershell
pnpm dev:backend
```

```powershell
pnpm dev:frontend
```

Open the web URL printed by Expo, usually `http://localhost:8081`.

## Build and typecheck independently

```powershell
pnpm build:frontend
pnpm build:backend
pnpm --filter @caro/frontend android
pnpm typecheck:frontend
pnpm typecheck:backend
```

See [DEPLOYMENT.md](./DEPLOYMENT.md) for Render, Atlas, and EAS setup.
