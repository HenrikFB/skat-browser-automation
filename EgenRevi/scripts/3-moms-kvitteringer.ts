/**
 * Script 3: Hent momskvitteringer
 *
 * Logger ind, vælger kundeprofil, navigerer til Momskvitteringer,
 * og downloader kvitteringer som PDF (op til --max stk).
 *
 * Brug:
 *   npx tsx scripts/3-moms-kvitteringer.ts                        # 3 kvitteringer, første kunde
 *   npx tsx scripts/3-moms-kvitteringer.ts --cvr 12345678         # specifik kunde
 *   npx tsx scripts/3-moms-kvitteringer.ts --max 5                # op til 5 kvitteringer
 *   npx tsx scripts/3-moms-kvitteringer.ts --headless             # headless (kræves til PDF)
 */

import { launchBrowser, loadCredentials, findKunde, parseArgs } from "./helpers/browser"
import { login } from "./helpers/login"
import { vaelgProfil } from "./helpers/vaelg-profil"
import { runModule } from "./helpers/module-runner"
import { momsKvitteringer } from "./modules/moms-kvitteringer"

function parseMaxArg(): number {
  const args = process.argv.slice(2)
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--max" && args[i + 1]) {
      const n = parseInt(args[i + 1], 10)
      if (!isNaN(n) && n > 0) return n
    }
  }
  return 3
}

async function main() {
  const { cvr, headless } = parseArgs()
  const maxIterations = parseMaxArg()
  const creds = await loadCredentials()
  const kunde = findKunde(creds.kunder, cvr)

  console.log(`\n=== SKAT TastSelv: Moms Kvitteringer ===`)
  console.log(`Revisor: ${creds.revisor.navn} (CVR: ${creds.revisor.cvr})`)
  console.log(`Kunde:   ${kunde.navn} (CVR: ${kunde.cvr})`)
  console.log(`Max:     ${maxIterations} kvitteringer`)
  if (!headless) {
    console.log(`OBS:     PDF-generering kræver --headless. I headed mode springes PDF over.\n`)
  }

  const { browser, page } = await launchBrowser(headless)

  try {
    await login(page, creds.revisor)
    await vaelgProfil(page, kunde)

    const result = await runModule(page, momsKvitteringer, { maxIterations, kundeCvr: kunde.cvr })

    console.log(`\n[DONE] ${result.itemsProcessed} kvittering(er) behandlet.`)
    if (result.errors.length > 0) {
      console.log(`       ${result.errors.length} fejl opstod (se log ovenfor).`)
    }
    console.log(`       PDF'er gemt i data/kvitteringer/${kunde.cvr}/`)
  } catch (error) {
    const msg = String(error ?? "")
    const isClosed = /Target.*closed|context.*closed|Connection closed/i.test(msg)
    if (!isClosed) {
      console.error(`\n[FEJL] ${error}`)
      try {
        await page.screenshot({ path: "data/moms-fejl.png" })
        console.error(`       Screenshot gemt: data/moms-fejl.png`)
      } catch {
        // page allerede lukket
      }
    }
  } finally {
    await browser.close()
  }
}

main()
