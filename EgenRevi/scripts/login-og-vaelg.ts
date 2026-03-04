/**
 * Kombineret script: Log ind + vælg kundeprofil
 *
 * Identisk med 2-vaelg-profil.ts – eksplicit entry point til det fulde flow.
 *
 * Brug:
 *   npx tsx scripts/login-og-vaelg.ts                     # bruger første kunde
 *   npx tsx scripts/login-og-vaelg.ts --cvr 12345678      # specifik kunde
 *   npx tsx scripts/login-og-vaelg.ts --headless
 */

import { launchBrowser, loadCredentials, findKunde, parseArgs } from "./helpers/browser"
import { login } from "./helpers/login"
import { vaelgProfil } from "./helpers/vaelg-profil"

async function main() {
  const { cvr, headless } = parseArgs()
  const creds = await loadCredentials()
  const kunde = findKunde(creds.kunder, cvr)

  console.log(`\n=== SKAT TastSelv: Fuldt Flow (Login + Vælg Profil) ===`)
  console.log(`Revisor: ${creds.revisor.navn} (CVR: ${creds.revisor.cvr})`)
  console.log(`Kunde:   ${kunde.navn} (CVR: ${kunde.cvr})\n`)

  const { browser, page } = await launchBrowser(headless)

  try {
    await login(page, creds.revisor)
    await vaelgProfil(page, kunde)

    console.log(`\n[DONE] Fuldt flow gennemført. Nu på kundens forside.`)
    console.log(`       Tryk Ctrl+C for at lukke.\n`)

    await page.waitForTimeout(600_000)
  } catch (error) {
    const msg = String(error ?? "")
    const isClosed = /Target.*closed|context.*closed|Connection closed/i.test(msg)
    if (!isClosed) {
      console.error(`\n[FEJL] ${error}`)
      try {
        await page.screenshot({ path: "data/flow-fejl.png" })
        console.error(`       Screenshot gemt: data/flow-fejl.png`)
      } catch {
        // page allerede lukket
      }
    }
  } finally {
    await browser.close()
  }
}

main()
