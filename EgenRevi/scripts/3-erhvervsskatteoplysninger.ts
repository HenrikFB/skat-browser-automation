/**
 * Script: Hent erhvervsskatteoplysninger (MitID-login)
 *
 * Logger ind via MitID (manuelt i browseren), vælger kundeprofil,
 * navigerer til Erhvervsskatteoplysninger, vælger indkomstår
 * og eksporterer som PDF eller screenshot.
 *
 * Brug:
 *   npx tsx scripts/3-erhvervsskatteoplysninger.ts                     # første kunde, indkomstår 2025, PDF
 *   npx tsx scripts/3-erhvervsskatteoplysninger.ts --cvr 12345678      # specifik kunde
 *   npx tsx scripts/3-erhvervsskatteoplysninger.ts --aar 2024,2023     # flere indkomstår
 *   npx tsx scripts/3-erhvervsskatteoplysninger.ts --format screenshot # screenshot i stedet for PDF
 */

import { chromium } from "playwright"
import { loadCredentials, findKunde } from "./helpers/browser"
import { vaelgProfil } from "./helpers/vaelg-profil"
import { runModule } from "./helpers/module-runner"
import { erhvervsskatteoplysninger } from "./modules/erhvervsskatteoplysninger"
import { mitidLogin } from "./mitid-test/mitid-login"

const VALID_YEARS = [2019, 2020, 2021, 2022, 2023, 2024, 2025]

function parseArgs(): { cvr?: string; aar: number[]; format: "pdf" | "screenshot" } {
  const args = process.argv.slice(2)
  let cvr: string | undefined
  let aar: number[] = [2025]
  let format: "pdf" | "screenshot" = "pdf"

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--cvr" && args[i + 1]) {
      cvr = args[++i]
    }
    if (args[i] === "--aar" && args[i + 1]) {
      const raw = args[++i].trim()
      const years = raw.split(",").map((s) => parseInt(s.trim(), 10))
      const valid = years.filter((y) => !isNaN(y) && VALID_YEARS.includes(y))
      if (valid.length > 0) aar = valid
      else console.warn(`[OBS] Ugyldige år i --aar ${raw}; bruger default 2025.`)
    }
    if (args[i] === "--format" && args[i + 1]) {
      const v = args[++i].toLowerCase()
      if (v === "pdf" || v === "screenshot") format = v
    }
  }

  return { cvr, aar, format }
}

async function main() {
  const { cvr, aar, format } = parseArgs()
  const creds = await loadCredentials()
  const kunde = findKunde(creds.kunder, cvr)

  console.log(`\n=== SKAT TastSelv: Erhvervsskatteoplysninger (MitID) ===`)
  console.log(`Kunde:      ${kunde.navn} (CVR: ${kunde.cvr})`)
  console.log(`Indkomstår: ${aar.join(", ")}`)
  console.log(`Format:     ${format}\n`)

  const browser = await chromium.launch({ headless: false, slowMo: 50 })
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    locale: "da-DK",
  })
  const page = await context.newPage()
  page.setDefaultTimeout(30_000)

  try {
    await mitidLogin(page)
    await vaelgProfil(page, kunde)

    const result = await runModule(page, erhvervsskatteoplysninger, {
      maxIterations: 50,
      kundeCvr: kunde.cvr,
      moduleConfig: { indkomstaar: aar, exportFormat: format },
    })

    console.log(`\n[DONE] ${result.itemsProcessed} indkomstår behandlet.`)
    if (result.errors.length > 0) {
      console.log(`       ${result.errors.length} fejl opstod (se log ovenfor).`)
    }
    console.log(`       Filer gemt i data/skatteoplysninger/${kunde.cvr}/`)
  } catch (error) {
    const msg = String(error ?? "")
    const isClosed = /Target.*closed|context.*closed|Connection closed/i.test(msg)
    if (!isClosed) {
      console.error(`\n[FEJL] ${error}`)
      try {
        await page.screenshot({ path: "data/erhvervsskatteoplysninger-fejl.png" })
        console.error(`       Screenshot gemt: data/erhvervsskatteoplysninger-fejl.png`)
      } catch {
        // page allerede lukket
      }
    }
  } finally {
    await browser.close()
  }
}

main()
