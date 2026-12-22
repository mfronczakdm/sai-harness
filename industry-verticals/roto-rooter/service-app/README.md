# Roto-Rooter Field: the technician's app

A stand-alone Next.js app for service technicians. It is not a SitecoreAI rendering host and has no Sitecore SDK:

| Source | What it supplies | How |
|---|---|---|
| **SitecoreAI** (governed content) | Field alerts, technician procedures, service offers, talk tracks (what to say, what never to say, which signals mean what) | Experience Edge GraphQL (`src/lib/edge.ts`), published items only with a live context id |
| **Content Hub** | Images on alerts, offers and procedures | public links held in the Sitecore Image fields |
| **JD Edwards EnterpriseOne** | Schedule, service orders, customer (AN8), equipment, history, receivables, prices, truck stock, status write-back | AIS Orchestrator calls (`src/lib/jde.ts`); a built-in simulator answers when `JDE_ORCHESTRATOR_URL` is empty |
| **Digital activity** | Pages viewed on rotorooter.com, FLO questions, offer clicks, online booking | `POST /api/events` from the website (seeded sample history + live events) |

Every block in the app carries a stamp naming its system of record.

## Screens
- **Sign in** (`/`), **Today** (`/today`): route, map, acknowledgement bar for required alerts, branch alerts, truck.
- **Job** (`/jobs/<service order>`): Brief (before you knock, alerts, opening line, likely interests, customer, activity timeline, live updates every 8 s), Equipment, Procedure (tap-off steps, parts vs truck stock), Offers (recommended from the customer's interests, quote from JD Edwards prices), Wrap-up (status write-back, text approved content to the customer).
- **Alerts** (`/alerts`), **Library** (`/library`, `/library/<id>`), **Ask FLO** (`/flo`: answers only from published content).

## Content model (SitecoreAI)
Templates: `/sitecore/templates/Project/RotoRooter/Service App` — Field Alert, Service Offer, Technician Procedure, Talk Track.
Items: `/sitecore/content/RotoRooter/rotorooter/Data/Service App/{Field Alerts, Offers, Procedures, Talk Tracks}`.
A Service Offer's **Web Promo** field points at the promo item the website shows, so one approved offer feeds both channels.

## Run locally
```bash
cp .env.example .env.local   # set SITECORE_EDGE_CONTEXT_ID at least
npm install
npm run dev                  # http://localhost:3010
```
Live activity from the website: set `NEXT_PUBLIC_SERVICE_APP_URL=http://localhost:3010` in the website's `.env.local`, restart
it, open `http://localhost:3005/?demoAs=frank-thomas`. Reset between demos: `DELETE /api/events?customer=frank-thomas`.

## Deploy on Vercel
1. New Vercel project from this repository, **Root Directory** `industry-verticals/roto-rooter/service-app` (framework: Next.js).
2. Environment variables (see `.env.example`): `SITECORE_EDGE_CONTEXT_ID` (a **live** context id), `PUBLIC_SITE_URL`,
   `EVENTS_ALLOWED_ORIGINS` (the website's URL), optional `ANTHROPIC_API_KEY`.
3. Add a Redis store (Vercel Marketplace → Upstash) so live events survive between serverless invocations; it sets
   `KV_REST_API_URL` / `KV_REST_API_TOKEN` (or set `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`).
4. On the website's Vercel project set `NEXT_PUBLIC_SERVICE_APP_URL` to this app's URL and redeploy it.
5. Publish the `Data/Service App` items (and the templates) to Edge: the live context id serves only published content.

The JD Edwards simulator keeps status changes in memory, so on Vercel they last only for the life of one server instance.
