# ConusAI Cloud — template examples

Source for the starter templates in the ConusAI Cloud template catalog
("New Project → Template"). Each directory is one template; prebuilt images
are published to GHCR by the workflow in `.github/workflows/`.

| Template | Directory | Image |
|---|---|---|
| Observability Starter (Cadence) | `observability-starter/` | `ghcr.io/conusai/observability-starter:latest` |

## Observability Starter — "Cadence"

A single-file Node.js app: a mock revenue-analytics SaaS with a
visit → signup → subscribe funnel, a **Simulate a user journey** action,
structured JSON logs, and a `/healthz` endpoint. Listens on port 3000.

Run locally:

```bash
cd observability-starter && node server.js
```

© Conus AI, UAB. Provided for use with ConusAI Cloud.
