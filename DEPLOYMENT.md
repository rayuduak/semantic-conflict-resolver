# Deployment Guide

**Autonomous RAN Semantic Conflict Resolver (rApp-SCR)**

This project deploys as **two services**, not one.

| Part | Host | Why |
|---|---|---|
| React frontend | **Netlify** | Static bundle — exactly what Netlify is built for |
| FastAPI backend | **Render** | Long-running, stateful, serves a persistent WebSocket |

## Why the backend cannot run on Netlify

This is a hard architectural constraint, not a configuration gap:

- **In-memory state** — the `orchestrator` holds the NetworkX graph in process memory. Netlify Functions are stateless; each invocation starts cold.
- **A 2-second telemetry loop** — a continuous background task. Serverless functions are time-capped and only run while handling a request.
- **A persistent WebSocket** at `/ws/telemetry`. Netlify does not accept inbound WebSocket connections.

No `netlify.toml` setting changes any of this. The backend needs a host that runs a real process.

---

## Step 1 — Deploy the backend to Render

1. Go to the [Render dashboard](https://dashboard.render.com/) → **New** → **Blueprint**.
2. Connect this repository. Render reads [`render.yaml`](./render.yaml) automatically.
3. Approve the plan and deploy.
4. Copy the resulting URL, e.g. `https://semantic-conflict-resolver-api.onrender.com`.

Confirm it is live:

```bash
curl https://<your-backend>.onrender.com/health
# {"status":"ok","scenario":"stadium_spike","coordinator_enabled":true,"tick":42}
```

### Free-tier caveats

- The instance **sleeps after ~15 minutes idle**, with a ~50 second cold start. The frontend's WebSocket reconnects by itself, but the first load after idle is slow. For a live demo, either upgrade to Starter or load the page a minute beforehand.
- **State resets on restart or redeploy.** The graph lives in memory, so the simulation restarts from tick 0. Expected for a demo — and precisely what the Neo4j / RDF GraphDB production path addresses.

---

## Step 2 — Deploy the frontend to Netlify

1. [Netlify dashboard](https://app.netlify.com/) → **Add new site** → **Import an existing project**.
2. Connect this repository. Netlify reads [`netlify.toml`](./netlify.toml), so build settings are already correct:
   - Base directory `frontend`
   - Build command `npm ci && npm run build`
   - Publish directory `dist` (resolved as `frontend/dist`)
3. **Before the first build**, set the backend URL under **Site configuration → Environment variables**:

   | Key | Value |
   |---|---|
   | `VITE_API_URL` | `https://<your-backend>.onrender.com` |

4. Deploy.

> **Important:** `VITE_*` variables are inlined at **build time**, not read at runtime. Changing `VITE_API_URL` requires a **redeploy** — "Clear cache and deploy site" — to take effect.
>
> Use `https://`, with **no trailing slash**. The frontend derives the WebSocket URL by rewriting the scheme, so `https://` becomes `wss://` automatically. An `http://` value would produce an insecure `ws://` connection that browsers block on an HTTPS page.

---

## Step 3 — Verify

1. Open the Netlify URL.
2. The connection indicator should read **connected**.
3. Cells, conflicts and KPIs should update every ~2 seconds.
4. Switch scenarios from the header; the topology should respond.

### If the frontend loads but shows no data

| Symptom | Cause | Fix |
|---|---|---|
| Stuck "connecting", console shows `ws://` blocked | `VITE_API_URL` uses `http://` | Change to `https://`, redeploy |
| Requests go to `localhost:8000` | `VITE_API_URL` unset at build time | Set it, then **clear cache and deploy** |
| First load hangs ~50s, then works | Render free tier cold start | Expected; upgrade plan or pre-warm |
| CORS error in console | Backend not reachable, or URL typo | Check `/health` directly |

CORS is already open on the backend (`allow_origins=["*"]` in `backend/main.py`), so any Netlify domain is accepted without configuration.

---

## Local development

```bash
# Windows — starts backend, waits 5s, then frontend
run.bat
```

Or manually, in two terminals:

```bash
# Backend  → http://localhost:8000
python -m uvicorn backend.main:app --reload --port 8000

# Frontend → http://localhost:5173
cd frontend && npm run dev
```

With `VITE_API_URL` unset, the frontend falls back to `http://<current-hostname>:8000`, so local development needs no environment configuration.

---

## Security note before going public

`allow_origins=["*"]` lets **any** website call this API. That is fine for a public read-only demo, but the API also exposes **state-changing** endpoints — `/api/scenario`, `/api/coordinator/toggle`, `/api/reset` — which anyone who finds the URL can invoke.

For anything beyond a throwaway demo, restrict origins in `backend/main.py`:

```python
allow_origins=["https://<your-site>.netlify.app"],
```
