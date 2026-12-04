# Deploying DEAM-FODS (AutoFix) on Render

This repository includes a Render Blueprint ([render.yaml](./render.yaml)) that deploys two services:

1. **`deam-fods-api`** — FastAPI + Uvicorn Web Service (`rootDir: backend`, Python 3.12 via `backend/.python-version`, single worker `--workers 1` to preserve the in-memory SSE stream `/rfid/stream`).
2. **`deam-fods-web`** — React + Vite Static Site (`rootDir: Client`, `dist` publish path, `/* -> /index.html` SPA rewrite).

---

## 1. Prerequisites (Supabase)

Before deploying to Render, complete [SUPABASE_SETUP.md](./SUPABASE_SETUP.md):

1. Run the SQL schema, RLS setup, triggers, and `resolve_ticket` RPC in Supabase SQL Editor.
2. Create the two private storage buckets: `ticket-images` and `asset-images`.
3. Collect from **Supabase Dashboard -> Project Settings -> API**:
   - `SUPABASE_URL` / `VITE_SUPABASE_URL`
   - `SUPABASE_ANON_KEY` (`VITE_SUPABASE_ANON_KEY`)
   - `SUPABASE_SERVICE_KEY` (server-side secret key; **never** put in frontend env vars)

---

## 2. Deploy via Render Blueprint (`render.yaml`)

1. Push this repository (including `render.yaml` and `backend/.python-version`) to GitHub.
2. Open **Render Dashboard -> New + -> Blueprint** and select the repository.
3. Fill in the prompted `sync: false` secrets:
   - **`deam-fods-api`**:
     - `SUPABASE_URL`
     - `SUPABASE_SERVICE_KEY`
     - `GEMINI_API_KEY` (from Google AI Studio; if blank, AI triage automatically uses the safe fallback scorer)
   - **`deam-fods-web`**:
     - `VITE_SUPABASE_URL`
     - `VITE_SUPABASE_ANON_KEY`
4. Click **Apply**. `VITE_API_URL` is automatically wired from `deam-fods-api`'s public `RENDER_EXTERNAL_URL`, and `VITE_USE_MOCKS` is set to `"false"`.

> **Custom domain or renamed static service?**
> Add your frontend origin(s) as a comma-separated list in `deam-fods-api`'s `CORS_ORIGIN` environment variable (no trailing slash), e.g.:
> `https://app.yourdomain.com,http://localhost:5173`

---

## 3. Manual Setup Alternative (Without Blueprint)

If creating services manually in Render Dashboard:

### Backend Web Service
- **Runtime:** Python 3 (`Root Directory`: `backend`, auto-reads `backend/.python-version`)
- **Build Command:** `pip install --upgrade pip && pip install -r requirements.txt`
- **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT --workers 1 --proxy-headers --forwarded-allow-ips "*"`
- **Health Check Path:** `/health`
- **Environment Variables:** `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-2.5-flash`, `CORS_ORIGIN=https://<your-frontend>.onrender.com`, `MAX_IMAGE_BYTES=1048576`

### Frontend Static Site
- **Root Directory:** `Client`
- **Build Command:** `npm ci && npm run build`
- **Publish Directory:** `dist`
- **Rewrite Rule:** Source `/*` -> Destination `/index.html` (Action: **Rewrite**)
- **Environment Variables:** `VITE_API_URL=https://<your-backend>.onrender.com`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_USE_MOCKS=false`

---

## 4. Post-Deploy Steps

1. **Configure Supabase Auth URLs:**
   In **Supabase Dashboard -> Authentication -> URL Configuration**, set **Site URL** to `https://<your-frontend>.onrender.com` and add `https://<your-frontend>.onrender.com/**` to **Redirect URLs**.
2. **Seed initial users, assets, and scanner:**
   Run once locally against your production Supabase project (with `backend/.env` pointing to your Supabase project):
   ```bash
   cd backend
   python -m scripts.seed
   ```
3. **Verify deployment:**
   - Backend health: `GET https://<your-backend>.onrender.com/health` -> `{"status":"ok"}`
   - Frontend: open `https://<your-frontend>.onrender.com` and sign in.
   - Test simulated RFID tap against Render:
     ```bash
     cd backend
     python -m scripts.esp_simulator --url https://<your-backend>.onrender.com
     ```
4. **Pointing ESP32 Hardware to Render:**
   Render terminates TLS at its edge, so update the ESP32 sketch (`espCode.md`) to use HTTPS with `WiFiClientSecure` (`client.setInsecure()` or Render's root CA) and set:
   ```cpp
   const char* SERVER_URL = "https://<your-backend>.onrender.com/rfid/tap";
   ```

> **Note on Render Free Tier:** Free Python Web Services spin down after 15 minutes of inactivity (first request after idle takes ~30–50s). Use a paid Starter plan if ESP32 hardware needs zero cold-start latency or uninterrupted SSE streams.

---

## 5. Deploying Frontend on Vercel (Optional Alternative to Render Static Site)

If hosting `Client/` on Vercel instead of Render Static Sites:

- Set **Root Directory** in Vercel Project Settings to `Client`.
- [Client/vercel.json](./Client/vercel.json) provides the catch-all SPA rewrite (`/(.*) -> /index.html`) so deep links (`/login`, `/portal`, `/tech`, `/admin`) work on refresh.
- Set `VITE_API_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_USE_MOCKS=false` in Vercel Environment Variables, and add your Vercel origin (e.g. `https://your-app.vercel.app`) to the Render backend's `CORS_ORIGIN`.
