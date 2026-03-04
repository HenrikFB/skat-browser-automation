# SKAT Browser Automation

Automated data extraction from the Danish tax authority (SKAT TastSelv) using Playwright browser automation with a hybrid human-in-the-loop architecture for MitID authentication.

## The Problem

Danish accounting firms need to regularly retrieve tax data for dozens of clients from SKAT's web portal. Each client requires:
1. MitID login (two-factor authentication with QR code scan)
2. Profile selection (switching between client companies)
3. Navigation through multiple pages to find and export data

This is tedious, repetitive, and error-prone when done manually for 50+ clients.

## The Solution

A browser automation system that:
- **Streams a live browser** to the user for the MitID login step (the only part requiring human interaction)
- **Automatically navigates** SKAT after authentication — selecting profiles, switching between clients, and scraping data
- **Handles errors gracefully** — retry logic, module availability detection, and run-level retry for failed tasks

## Architecture

```
┌──────────────────┐     ┌───────────────────────────────────────────┐
│  tax-collector-ui │────▶│  accounting-automation (Docker)           │
│  (Next.js)        │     │                                           │
│                   │     │  Fastify API                              │
│  - Start session  │     │       ↕                                   │
│  - MitID iframe   │     │  Playwright (Chromium)                   │
│  - Config jobs    │     │       ↕                                   │
│  - View results   │     │  Xvfb → x11vnc → noVNC (live stream)    │
└──────────────────┘     └───────────────────────────────────────────┘
```

### Flow

1. User clicks "Start Session" in the frontend
2. Backend launches Chromium on a virtual display, streams via noVNC
3. User sees the MitID login page in an embedded iframe and scans QR code
4. After authentication, the iframe hides and automation takes over
5. Backend navigates SKAT: switches between client profiles, runs selected modules
6. Results (success/failed/skipped per client per module) displayed in the frontend

## Projects

| Directory | Description |
|-----------|-------------|
| [`accounting-automation/`](./accounting-automation/) | Node.js + Fastify + Playwright backend. Docker container with Xvfb + noVNC. |
| [`tax-collector-ui/`](./tax-collector-ui/) | Next.js frontend with shadcn/ui. Embedded noVNC, job config, real-time progress. |
| [`EgenRevi/`](./EgenRevi/) | Legacy POC — local Playwright automation in a Next.js app. Kept for reference. |

## Automation Modules

| Module | Description |
|--------|-------------|
| Erhvervsskatteoplysninger | Corporate tax information per income year |
| Momskvitteringer | VAT receipts and declarations |
| Selskabsskat Oplysningsskema | Corporate tax returns via DIAS portal |
| Kundeliste | Firm's own client list from SKAT |

## Tech Stack

- **Backend**: Node.js, TypeScript, Fastify, Playwright
- **Frontend**: Next.js 14, React, Tailwind CSS, shadcn/ui
- **Infrastructure**: Docker, Xvfb, x11vnc, noVNC, Openbox
- **Key patterns**: Hybrid automation (human + bot), session state export/import, element-level retry with exponential backoff

## Key Technical Decisions

- **noVNC over Browserless.io**: Self-hosted solution for full control, no vendor costs, and GDPR compliance (no third-party access to MitID credentials)
- **Headed browser in Docker**: Xvfb provides a virtual display for Playwright's headed mode, enabling the live stream for MitID login
- **storageState() for session management**: Playwright's built-in session export allows session recovery and enables future hybrid architectures (managed login + self-hosted headless workers)
- **Module availability detection**: Pre-checks whether a client has access to a specific module before attempting automation, distinguishing "not available" from "failed"

## Getting Started

```bash
# Start the backend (Docker)
cd accounting-automation
docker compose up --build

# Start the frontend
cd tax-collector-ui
npm install && npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to start a session.

## Disclaimer

This project is a portfolio demonstration of browser automation techniques. It interacts with the Danish tax authority's public web portal. All customer data shown in the code is fictitious.
