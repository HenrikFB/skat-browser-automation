# tax-collector-ui

Frontend for the SKAT browser automation system. Provides a web interface for initiating MitID login sessions, selecting customers and modules, monitoring automation progress, and viewing results.

## Screenshots (Concept)

The UI guides the user through a multi-step flow:

1. **Start session** — launches a remote browser and shows a live noVNC stream
2. **MitID login** — user scans QR code in the embedded browser view
3. **Configure job** — select customers and modules to automate
4. **Monitor progress** — real-time progress bar and current task info
5. **View results** — success/failed/skipped status per customer per module, with retry option

## Key Features

- **Embedded live browser**: noVNC iframe for MitID login (disappears after auth)
- **Job configuration**: Multi-select customers and modules
- **Real-time polling**: Live progress updates during automation
- **Error visibility**: Failed vs. skipped task distinction with retry support
- **Auto-retry**: Optional checkbox to automatically re-run failed tasks
- **Session restore test**: Verify `storageState()` persistence

## Tech Stack

- Next.js 14 (App Router)
- React + TypeScript
- Tailwind CSS
- shadcn/ui components

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Requires the `accounting-automation` backend running on port 3001.

## Project Structure

```
app/
├── page.tsx                  # Landing page — create new session
├── session/[id]/page.tsx     # Session detail — login, config, results
└── layout.tsx                # Root layout with theme
lib/
├── api.ts                    # API client (fetch wrapper for backend)
└── utils.ts                  # Utility helpers
components/
└── ui/                       # shadcn/ui components
```

## Environment

| Variable | Default | Description |
|----------|---------|-------------|
| `NEXT_PUBLIC_API_URL` | `http://localhost:3001` | Backend API base URL |
| `NEXT_PUBLIC_VNC_URL` | `http://localhost:6080` | noVNC base URL |
