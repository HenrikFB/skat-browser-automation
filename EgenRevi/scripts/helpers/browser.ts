import { chromium, type Browser, type Page } from "playwright"
import fs from "fs/promises"
import path from "path"

export interface Revisor {
  cvr: string
  tastselvKode: string
  navn: string
}

export interface Kunde {
  cvr: string
  navn: string
}

export interface SkatCredentials {
  revisor: Revisor
  kunder: Kunde[]
}

const CREDENTIALS_PATH = path.join(
  process.cwd(),
  "data",
  "skat-credentials.json",
)

export async function loadCredentials(): Promise<SkatCredentials> {
  const raw = await fs.readFile(CREDENTIALS_PATH, "utf-8")
  return JSON.parse(raw)
}

export function findKunde(
  kunder: Kunde[],
  cvr?: string,
): Kunde {
  if (cvr) {
    const found = kunder.find((k) => k.cvr === cvr)
    if (!found) throw new Error(`Kunde med CVR ${cvr} ikke fundet i data/skat-credentials.json`)
    return found
  }
  if (!kunder.length) throw new Error("Ingen kunder i data/skat-credentials.json")
  return kunder[0]
}

export function parseArgs(): { cvr?: string; headless: boolean } {
  const args = process.argv.slice(2)
  let cvr: string | undefined
  let headless = false

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--cvr" && args[i + 1]) {
      cvr = args[++i]
    }
    if (args[i] === "--headless") {
      headless = true
    }
  }

  return { cvr, headless }
}

export async function launchBrowser(headless = false): Promise<{ browser: Browser; page: Page }> {
  const browser = await chromium.launch({
    headless,
    slowMo: headless ? 0 : 50,
  })
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    locale: "da-DK",
  })
  const page = await context.newPage()
  page.setDefaultTimeout(30_000)
  return { browser, page }
}
