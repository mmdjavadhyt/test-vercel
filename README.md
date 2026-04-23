# Vercel Relay

This directory contains a Vercel rewrite frontend that proxies relay traffic to an external backend.

## How to deploy

1. Push this repository to GitHub.
2. In Vercel, import the repository.
3. Set the project root to `vercel_app_scripts`.
4. Add an environment variable named `RELAY_ORIGIN` with the base URL of your external VPS relay backend.
5. Deploy.

If your network only allows `vercel.com`, set the Python config `vercel_front_domain` to `vercel.com`. The app host still comes from `vercel_url`, but requests are rewritten to `RELAY_ORIGIN`.

The rewrite rules live in [vercel.ts](vercel.ts), matching Vercel's project-level routing format.

## Local run with nodemon

1. Install dependencies in this directory:

```bash
npm install
```

2. Start the Vercel-style frontend locally:

```bash
npm run dev
```

3. Set `RELAY_ORIGIN` to point at your running backend, for example `http://127.0.0.1:3000` or `https://relay.example.com`.

4. To run the backend itself on a VPS or locally with nodemon, use:

```bash
npm run relay:dev
```

5. The backend listens on `http://127.0.0.1:3000` by default. Override with `PORT`, `RELAY_PORT`, or `HOST`.

## Endpoint

- `GET /api/relay` is rewritten to the external backend.
- `POST /api/relay` is rewritten to the external backend.
- The standalone Node server in `server.js` exposes the actual relay backend.

## Client config

Use:

```json
{
  "mode": "vercel_app_scripts",
  "vercel_url": "https://your-project.vercel.app",
  "auth_key": "your-secret-password-here"
}
```