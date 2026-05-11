# GPU Usage Tracker

A self-hosted dashboard for tracking GPU instances your team runs on Modal, Vast.ai, and Runpod. Manual tracker — your team self-reports when they start and stop GPUs — with detailed logs of every event.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind v4 · Drizzle ORM · Turso (libSQL / hosted SQLite) · deployed on Vercel.

---

## Features

- See all running instances at a glance, with a live runtime counter that ticks every second.
- Launch a new "instance" with name, description, service, GPU type — one form, one button.
- Stop an instance with a single click. Both start and stop events are logged with metadata (service, GPU, exact timestamps, runtime).
- Per-instance log viewer — click "Logs" on any card to see the full audit trail.
- History section shows every instance that has been stopped, with its final runtime.
- Dark mode (follows OS).
- Mobile-responsive.

---

## Quick start (local)

```bash
npm install
cp .env.example .env.local
# Edit .env.local — easiest is to use a local file URL:
#   TURSO_DATABASE_URL=file:./local.db
#   TURSO_AUTH_TOKEN=
npm run db:generate    # generate the SQL migration from the schema
npm run db:migrate     # apply it to your local SQLite file
npm run dev            # → http://localhost:3000
```

Useful scripts:

| Script | Purpose |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run db:generate` | Generate a new migration after schema changes |
| `npm run db:migrate` | Apply pending migrations |
| `npm run db:push` | Push schema directly (skips migration files — interactive, dev only) |
| `npm run db:studio` | Launch Drizzle Studio to inspect rows in a browser |

---

## Deploy on Vercel + Turso

### 1. Create a Turso database (free tier, ~2 minutes)

```bash
curl -sSfL https://get.tur.so/install.sh | bash
turso auth signup            # opens browser
turso db create gpu-tracker
turso db show gpu-tracker --url       # copy as TURSO_DATABASE_URL
turso db tokens create gpu-tracker    # copy as TURSO_AUTH_TOKEN
```

### 2. Apply the schema to the remote DB

Set the remote credentials in `.env.local` (replacing the local file URL) and run:

```bash
npm run db:migrate
```

### 3. Push the code to GitHub

```bash
git add -A
git commit -m "Initial commit"
gh repo create gpu-tracker --private --source=. --push
# or push to an existing remote
```

### 4. Deploy on Vercel

1. Go to <https://vercel.com/new>, import your repo.
2. Under **Environment Variables**, add:
   - `TURSO_DATABASE_URL` = your `libsql://…` URL from step 1
   - `TURSO_AUTH_TOKEN` = the token from step 1
3. Click **Deploy**.

That's it. Vercel auto-deploys on every push to `main`.

### Netlify alternative

Next.js 16 works on Netlify via the [official adapter](https://docs.netlify.com/frameworks/next-js/overview/). Add the same two env vars in Netlify's site settings. Vercel is the smoother path though, since Next.js is theirs.

---

## Architecture

```
app/
├── page.tsx                  # Server Component — fetches & renders dashboard
├── layout.tsx                # Root layout + Sonner toaster
├── actions.ts                # Server Actions (createInstance, stopInstance, getInstanceLogs)
└── globals.css

components/
├── create-instance-form.tsx  # Client — form + Zod validation + toast feedback
├── instances-list.tsx        # Server — grid + empty state
├── instance-card.tsx         # Client — card, stop button, opens logs dialog
├── runtime-counter.tsx       # Client — ticks 1Hz for live runtime display
└── logs-dialog.tsx           # Client — modal that fetches per-instance logs

lib/
├── db/
│   ├── schema.ts             # Drizzle schema (instances, instance_logs)
│   └── index.ts              # libSQL client + Drizzle (lazy-initialized via Proxy)
├── constants.ts              # SERVICES + GPU_TYPES enums
├── validators.ts             # Zod schemas
└── utils.ts                  # cn(), formatDuration()
```

**Data model:**

- `instances` — one row per launched instance. Tracks `status` (`running` | `stopped`), `startedAt`, `stoppedAt`, plus the form fields.
- `instance_logs` — append-only audit log. Every create/start/stop writes an entry with `eventType`, a human-readable `message`, and a JSON `metadata` blob (timestamps, service, GPU, runtime). Logs cascade-delete with their parent instance.

**Why these choices:**

- **Server Actions** instead of REST API routes — less boilerplate, type-safe end-to-end, progressively enhanced (forms work even with JS disabled).
- **Drizzle** over Prisma — much smaller bundle, no codegen step, full SQL transparency.
- **Turso (libSQL)** over Postgres — same Drizzle code, faster cold starts on Vercel, generous free tier (9 GB), and a `file:./local.db` URL works for local dev with zero extra setup.
- **`force-dynamic`** on the dashboard route — every load shows fresh data; `revalidatePath('/')` inside actions then triggers an immediate re-render after a mutation.
- **Lazy DB init via Proxy** — the build doesn't fail if `TURSO_DATABASE_URL` isn't set at build time (Vercel build step works even on first deploy before env vars exist).

---

## Future enhancements (not built — these are easy adds if you want them)

- **Cost tracking** — add `costPerHour` to GPU constants, compute spend per instance and per team member.
- **Idle warnings** — flag any instance running > N hours without a stop event.
- **Auth** — drop in [Clerk](https://clerk.com) (Google OAuth, 5 minutes) and add a `createdBy` column to attribute instances to users.
- **Real Modal/Vast/Runpod integration** — replace the stub `start`/`stop` actions with API calls to each provider. Each has a published REST API; the schema is already shaped for it (you'd add a `providerInstanceId` field).
- **Live updates** — replace `revalidatePath` polling with [Turso's live queries](https://turso.tech/blog/live-queries) or server-sent events so other team members see status change in real time.
- **CSV export** of the history section, for monthly cost reporting.

---

## Tech notes

- Next.js 16 + Turbopack — fast dev/build, stable now.
- React 19 — `useTransition` powers the pending state on Start and Stop buttons.
- Tailwind v4 — single-file `@import "tailwindcss"`; no `tailwind.config.ts` needed.
- All Server Actions validate inputs with Zod before touching the DB.
- All page reads use `force-dynamic` — no stale cache.

---

## License

Private. Not for public distribution.
