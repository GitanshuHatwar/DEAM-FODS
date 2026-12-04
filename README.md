# AutoFix (DEAM-FODS)

**RFID-Based Smart Lab Maintenance, AI Triage & Industrial Ticketing System**

AutoFix connects physical **ESP32 + MFRC522 RFID readers**, a **FastAPI** backend with **Server-Sent Events (SSE)** and **Google Gemini AI triage**, **Supabase** (Postgres, Auth, Storage, Atomic RPCs), and a responsive **React + Vite** dashboard into one unified maintenance workflow.

![AutoFix Landing & Interactive RFID Stage](https://github.com/user-attachments/assets/4690b3fd-1f8a-4162-94ff-c680ebfd0107)
![AutoFix Operations & Queue Preview](https://github.com/user-attachments/assets/7e58b849-e859-4192-b10e-bc6a4ec416fe)

---

## Key Capabilities

### Role-Based Portals
- **User / Customer Portal (`/portal`)**
  - Self-registration (`/signup`) and role-guarded ticket tracking (`/portal`).
  - Raise fault tickets in under 2 minutes via active equipment dropdown or RFID UID lookup (`/assets/lookup`), with up to 2 client-compressed images (`browser-image-compression`, max 1 MB enforced server-side).
  - Real-time 3-step progress tracker (`pending_review` → `under_review` → `resolved`) with resolution root-cause and parts-replaced summaries.
- **Technician Operations (`/tech`)**
  - **Non-Preemptive Priority Queue:** Active `under_review` tickets stay pinned in **Tier 1** while `pending_review` tickets rank in **Tier 2** by AI severity, asset criticality, safety risk, ticket aging (`+0.1/hr`, capped at `+10`), or manual priority overrides.
  - **Live Hardware RFID Tap Panel (SSE):** Instant slide-over drawer (`/rfid/stream`) handling all 5 tap modes (`start`, `closeout`, `asset_only`, `unknown_tag`, `archived_tag`) with 3-second duplicate tap debounce.
  - **Atomic Close-Out:** Second tap opens close-out and executes the `resolve_ticket` Supabase RPC, atomically updating the ticket, status history, `incidents`, `maintenance_logs`, and `assets`.
- **Equipment Registry (`/tech/devices`)**
  - Every asset is keyed by its normalized RFID UID (`rfid_uid` primary key with `ON UPDATE CASCADE` for tag re-keying).
  - Tracks technical specifications (JSONB), lifecycle/warranty dates, up to 3 reference photos in private Supabase Storage, and a merged incident + maintenance timeline.
- **Admin Super-Console (`/admin`)**
  - Operations KPIs and Recharts telemetry (`TicketResolutionChart`, `PriorityDistributionChart`).
  - User & technician provisioning, role updates, deactivation/reactivation, password resets, and permanent delete guards (self-protection & last-admin protection).
  - Device lifecycle console (archive, restore, RFID re-key, safe delete).
  - ESP32 scanner provisioning & `X-Device-Key` rotation (SHA-256 hashed at rest, plaintext shown once).
  - Paginated, filterable Admin Audit Log with JSON change diffs.

---

## Architecture

```mermaid
flowchart LR
    ESP["ESP32 + MFRC522 Reader<br/>(16x2 LCD, LED, Button)"] -->|"POST /rfid/tap<br/>X-Device-Key"| API["FastAPI + Uvicorn<br/>(Single Worker · SSE Bus)"]
    UI["React + Vite SPA<br/>(Vercel / Render Static)"] -->|"REST + Bearer JWT"| API
    API -->|"SSE /rfid/stream<br/>(20s Keepalives)"| UI
    UI -->|"Supabase Auth (Anon Key)"| SUPA["Supabase<br/>(Postgres · Auth · Private Storage)"]
    API -->|"Service Role Key + RPC"| SUPA
    API -->|"Background Triage"| GEM["Google Gemini API<br/>(with Rule Fallback)"]
```

### Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 18, TypeScript, Vite 7, Tailwind CSS, Framer Motion, TanStack Query, React Router v6, Recharts, `@microsoft/fetch-event-source` |
| **Backend** | Python 3.12, FastAPI, Uvicorn, Pydantic v2 (`pydantic-settings`), `google-genai`, `supabase-py` |
| **Database & Storage** | Supabase Postgres (RLS deny-by-default + `resolve_ticket` RPC), Supabase Auth, Private Storage buckets (`ticket-images`, `asset-images`) |
| **Edge Hardware** | ESP32 + MFRC522 (13.56 MHz RFID), 16×2 I2C LCD (`hd44780`), status LED, tactile button |
| **Deployment** | Render (`render.yaml` Blueprint: Python Web Service + Static Site) & Vercel (`Client/vercel.json` SPA rewrites) |

---

## Project Structure

```text
DEAM-FODS/
├── backend/
│   ├── app/
│   │   ├── main.py                # FastAPI app, lifespan SSE loop, CORS, /health
│   │   ├── config.py              # Pydantic Settings (Supabase, Gemini, CORS)
│   │   ├── db.py                  # Supabase service-role client
│   │   ├── deps.py                # JWT auth, role guards, scanner key verification
│   │   ├── errors.py              # Standard JSON error envelope handlers
│   │   ├── routers/               # auth, assets, tickets, rfid, admin_*
│   │   └── services/              # tap state machine, SSE events, Gemini, priority, storage, audit
│   ├── scripts/
│   │   ├── seed.py                # Seed test users, 4 assets, scanner SCN-001, history
│   │   └── esp_simulator.py       # CLI simulator for POST /rfid/tap
│   ├── tests/                     # Pytest unit & deployment config tests
│   ├── .env.example
│   ├── .python-version            # Pins Python 3.12 for Render
│   └── requirements.txt
├── Client/
│   ├── src/
│   │   ├── auth/                  # AuthProvider, RoleGuard, Login, Signup, Deactivated page
│   │   ├── components/            # AppShell, ConnectionBadge, charts, UI primitives
│   │   ├── features/              # home, portal, tech, devices, tap (LiveTapDrawer), admin
│   │   ├── lib/                   # api.ts, supabase.ts, priority.ts, rfid.ts, imageCompression, mocks
│   │   ├── routes/AppRouter.tsx
│   │   └── styles/
│   ├── .env.example
│   ├── vercel.json                # Catch-all SPA rewrite for Vercel
│   └── package.json
├── render.yaml                    # Render Blueprint (API Web Service + Static Site)
├── RENDER_DEPLOY.md               # Step-by-step Render & Vercel deployment guide
├── SUPABASE_SETUP.md              # Full SQL schema, RLS, triggers, RPC & buckets
└── PROJECT_V1.1.md                # Full v1.1 system specification
```

---

## Local Development Setup

### 1. Set Up Supabase
Follow [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) to:
1. Create a Supabase project and collect `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` (service role key), and `SUPABASE_ANON_KEY`.
2. Create the two **private** storage buckets: `ticket-images` and `asset-images`.
3. Run the schema SQL, triggers, RLS setup, and `resolve_ticket` RPC function in the Supabase SQL Editor.

### 2. Run the Backend (`backend/`)

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

cp .env.example .env
# Edit .env with your SUPABASE_URL, SUPABASE_SERVICE_KEY, and GEMINI_API_KEY
```

*(Optional)* Seed sample users, 4 RFID assets, scanner `SCN-001`, and sample history:

```bash
python -m scripts.seed
```

Start the FastAPI server (single worker required for in-memory SSE):

```bash
uvicorn app.main:app --reload --port 8000
```

- Health check: `http://localhost:8000/health`
- Interactive OpenAPI docs: `http://localhost:8000/docs`

### 3. Run the Frontend (`Client/`)

```bash
cd Client
npm install
cp .env.example .env
npm run dev
```

> **Important:** Put your `.env` (or `.env.local`) file directly inside `Client/` (not `Client/src/`). Vite only reads environment files from the project root (`Client/`).

**Frontend Environment Modes (`Client/.env`):**
- **Mock Demo Mode (no backend/Supabase needed):**
  ```env
  VITE_USE_MOCKS=true
  ```
- **Live Backend Mode:**
  ```env
  VITE_API_URL=http://localhost:8000
  VITE_SUPABASE_URL=https://your-project-ref.supabase.co
  VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
  VITE_USE_MOCKS=false
  ```

### 4. Simulate Hardware RFID Taps

With the backend running (and database seeded via `scripts.seed`):

```bash
cd backend
python -m scripts.esp_simulator --rfid 04A3B2C1
# Or against a deployed Render backend:
python -m scripts.esp_simulator --url https://your-backend.onrender.com --rfid 04A3B2C1
```

---

## ESP32 Hardware Integration

The physical terminal (ESP32 + MFRC522 + 16×2 I2C LCD + LED + button) sends authenticated tap events:

- **Endpoint:** `POST /rfid/tap`
- **Headers:** `Content-Type: application/json`, `X-Device-Key: <scanner-plaintext-key>`
- **Body:** `{"rfid_uid": "04A3B2C1", "scanner_id": "SCN-001"}`

> **HTTPS Note (Render / Production):** Cloud hosts require TLS on port 443. In Arduino ESP32 firmware, use `WiFiClientSecure` (`#include <WiFiClientSecure.h>`) with `client.setInsecure()` (or a pinned Root CA) instead of plain `WiFiClient`, and use timeouts of `10000` ms connect / `45000` ms read if running on Render's Free tier to accommodate cold starts.

---

## API Overview

| Domain | Endpoints | Auth |
| --- | --- | --- |
| **Health** | `GET /`, `GET /health`, `HEAD /health` | Public |
| **Auth** | `GET /me` | Any active user (Bearer JWT) |
| **Assets** | `GET /assets`, `GET /assets/lookup?rfid=`, `GET/POST/PATCH /assets/{rfid}`, images, `/history`, `/maintenance`, `/archive`, `/restore`, `/rekey`, `DELETE /assets/{rfid}` | User (list/lookup), Technician/Admin, Admin-only lifecycle |
| **Tickets** | `POST /tickets`, `GET /tickets`, `GET /tickets/{id}`, `PATCH /tickets/{id}/priority`, `POST /tickets/{id}/resolve` | Customer (raise/own), Technician/Admin (queue/override/resolve) |
| **RFID & SSE** | `POST /rfid/tap`, `GET /rfid/stream`, `GET /rfid/latest` | `X-Device-Key` (tap), Technician/Admin JWT (stream/latest) |
| **Admin** | `/admin/users` (CRUD, activate/deactivate, password reset), `/admin/scanners` (CRUD, rotate key), `GET /admin/audit-log` | Admin only |

---

## Testing & Verification

### Backend Tests
```bash
cd backend
python -m pytest -v
```

### Frontend Build, Lint & Tests
```bash
cd Client
npm run build     # tsc --noEmit && vite build
npm run lint      # ESLint
npm test          # Vitest
```

---

## Deployment (Render & Vercel)

- **Render Blueprint (Backend + Frontend):** Uses [render.yaml](./render.yaml) — see the full guide in [RENDER_DEPLOY.md](./RENDER_DEPLOY.md).
- **Vercel Frontend + Render Backend:** Set Vercel's **Root Directory** to `Client` (picks up [Client/vercel.json](./Client/vercel.json) SPA rewrites), set `VITE_API_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_USE_MOCKS=false`, and include your Vercel origin in Render's `CORS_ORIGIN` environment variable.
- **Supabase Auth URLs:** Add your deployed frontend URL (and `https://<frontend-domain>/**`) in **Supabase Dashboard → Authentication → URL Configuration**.

---

## Further Documentation

- [PROJECT_V1.1.md](./PROJECT_V1.1.md) — Complete functional specification, priority math, and v1.1 architecture
- [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) — SQL schema, RLS policies, storage buckets, and `resolve_ticket` RPC
- [RENDER_DEPLOY.md](./RENDER_DEPLOY.md) — Render Blueprint, manual setup, and Vercel checklist
