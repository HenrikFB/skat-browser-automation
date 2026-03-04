# EgenRevi (Legacy POC)

Early proof-of-concept for automating Danish tax authority (SKAT) workflows using Playwright. This was the initial prototype that validated the core automation approach before being refactored into the `accounting-automation` + `tax-collector-ui` architecture.

> **Note**: This is a legacy project kept for reference. See the parent README for the current architecture.

## What It Does

A Next.js full-stack app that:
1. Opens a Playwright browser on the user's desktop
2. Navigates to SKAT TastSelv and waits for manual MitID login
3. Automatically selects customer profiles and runs configured modules
4. Scrapes tax data (Erhvervsskatteoplysninger, Momskvitteringer) and saves results locally

## Architecture

- **Next.js** (App Router) for both UI and API routes
- **Playwright** (local, headed) for browser automation
- **Module system**: Configurable per-customer automation modules
- **Job orchestrator**: Queue-based execution with worker pool

## Key Concepts Demonstrated

- Playwright automation with manual MitID intervention
- Module configuration system (enable/disable per customer)
- Parallel customer processing with worker pool
- Audit logging for automation runs
- Mock scraper for development without live SKAT access

## Project Structure

```
app/                          # Next.js pages + API routes
├── api/                      # REST endpoints (jobs, kunder, modules, config)
├── jobs/                     # Job management UI
├── kunder/                   # Customer list UI
├── moduler/                  # Module configuration UI
└── indstillinger/            # Settings page
lib/
├── automation/               # Engine + module map
├── modules/                  # Module configs + registry
├── orchestrator/             # Job orchestrator + worker pool
├── repositories/             # Local file-based data persistence
├── scrapers/                 # SKAT scraper interface + mock
├── services/                 # Business logic (CustomerService, JobService)
└── audit/                    # Audit logging
scripts/
├── 1-login.ts                # Step 1: Open browser + MitID login
├── 2-vaelg-profil.ts         # Step 2: Select customer profile
├── 3-erhvervsskatteoplysninger.ts  # Step 3a: Scrape tax info
├── 3-moms-kvitteringer.ts    # Step 3b: Scrape VAT receipts
├── 4-parallel-kunder.ts      # Run multiple customers in parallel
├── helpers/                  # Shared browser/navigation utilities
└── modules/                  # Standalone module implementations
```

## Limitations (Why It Was Replaced)

- Browser runs locally on the user's desktop (not containerized)
- No remote access — can't be deployed as a service
- MitID login requires the user to be physically present at the machine
- No session persistence or recovery
