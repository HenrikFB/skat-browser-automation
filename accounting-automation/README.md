# accounting-automation

Backend API for automating Danish tax authority (SKAT TastSelv) interactions using Playwright browser automation.

Runs a headed Chromium browser on a virtual display (Xvfb) and streams it via noVNC so the user can complete MitID login visually. After authentication, all subsequent navigation and data extraction runs automatically.

## Architecture

```
┌─────────────────────────────────────────────────┐
│  Docker Container                               │
│                                                 │
│  Xvfb (:99)  →  x11vnc  →  noVNC (port 6080)  │
│       ↑                                         │
│  Chromium (headed, Playwright)                  │
│       ↑                                         │
│  Fastify API (port 3001)                        │
└─────────────────────────────────────────────────┘
```

- **Xvfb**: Virtual framebuffer providing a headless X display
- **x11vnc + noVNC**: Streams the virtual display to the browser via WebSocket
- **Playwright**: Controls Chromium for MitID login and SKAT navigation
- **Fastify**: REST API for session management and job orchestration

## Key Features

- **Hybrid automation**: Live browser stream for MitID login (QR code), then fully automated navigation
- **Multi-module scraping**: Erhvervsskatteoplysninger, Momskvitteringer, Selskabsskat/DIAS, Kundeliste
- **Error handling**: Element-level retry with exponential backoff, module availability detection, run-level retry
- **Session persistence**: `storageState()` export/import for session recovery
- **Run logging**: Timestamped logs and JSON summaries for each automation run

## Tech Stack

- Node.js + TypeScript
- Fastify (REST API)
- Playwright (browser automation)
- Docker + Docker Compose
- Xvfb, x11vnc, noVNC (display streaming)

## Quick Start (Docker)

```bash
docker compose up --build
```

This starts:
- **Port 3001**: Fastify API
- **Port 6080**: noVNC (open in browser to see Chromium)

## Local Development

```bash
npm install
cp .env.example .env

# Terminal 1: Start virtual display + VNC
Xvfb :99 -screen 0 1280x800x24 &
x11vnc -display :99 -forever -nopw -shared -rfbport 5900 &
websockify --web /usr/share/novnc 6080 localhost:5900 &

# Terminal 2: Start the API
DISPLAY=:99 npm run dev
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/sessions` | Create session, launch browser, get noVNC URL |
| `GET` | `/sessions/:id` | Poll session status |
| `POST` | `/sessions/:id/select-profile` | Select customer profile by CVR |
| `POST` | `/sessions/:id/run-job` | Start automation (modules + customers) |
| `POST` | `/sessions/:id/retry-failed` | Re-run failed tasks |
| `POST` | `/sessions/:id/kundeliste` | Scrape firm's client list |
| `POST` | `/sessions/:id/restore-state` | Test session restore from saved state |
| `DELETE` | `/sessions/:id` | Destroy session |

## Project Structure

```
src/
├── server.ts                 # Fastify server entry point
├── routes/sessions.ts        # API route handlers
├── session/manager.ts        # Session lifecycle, job orchestration
├── browser/launcher.ts       # Chromium launch configuration
├── automation/
│   ├── navigation.ts         # SKAT navigation helpers
│   ├── module-map.ts         # Module registry
│   ├── module-runner.ts      # Generic module executor
│   └── modules/
│       ├── erhvervsskatteoplysninger.ts
│       ├── moms-kvitteringer.ts
│       ├── selskabsskat-oplysningsskema.ts
│       └── kundeliste.ts
└── util/
    ├── retry.ts              # Element-level retry with backoff
    └── run-logger.ts         # Run logging utility
```
