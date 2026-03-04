/**
 * Script 1: Log ind på SKAT TastSelv Erhverv
 *
 * Stopper efter login på "Vælg profil" siden, så du kan inspicere tilstanden.
 *
 * Brug:
 *   npx tsx scripts/1-login.ts
 *   npx tsx scripts/1-login.ts --headless
 */

import { launchBrowser, loadCredentials, parseArgs } from "./helpers/browser"
import { login } from "./helpers/login"

async function main() {
  const { headless } = parseArgs()
  const { revisor } = await loadCredentials()

  console.log(`\n=== SKAT TastSelv Login ===`)
  console.log(`Revisor: ${revisor.navn} (CVR: ${revisor.cvr})\n`)

  const { browser, page } = await launchBrowser(headless)

  try {
    await login(page, revisor)
    console.log(`\n[DONE] Login gennemført. Browser forbliver åben.`)
    console.log(`       Tryk Ctrl+C for at lukke.\n`)

    // Hold browser åben så brugeren kan inspicere
    await page.waitForTimeout(600_000)
  } catch (error) {
    const msg = String(error ?? "")
    const isClosed = /Target.*closed|context.*closed|Connection closed/i.test(msg)
    if (!isClosed) {
      console.error(`\n[FEJL] ${error}`)
      try {
        await page.screenshot({ path: "data/login-fejl.png" })
        console.error(`       Screenshot gemt: data/login-fejl.png`)
      } catch {
        // page allerede lukket
      }
    }
  } finally {
    await browser.close()
  }
}

main()
