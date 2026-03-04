/**
 * Script 4: Parallel test – flere browsere samtidigt
 *
 * Starter N browsere (én per kunde), logger ind i hver med samme revisor,
 * vælger hver sin kunde, og kan optionelt køre moms (1 kvittering) per browser.
 * Bruges til at teste om SKAT tillader flere samtidige sessioner.
 *
 * Brug:
 *   npx tsx scripts/4-parallel-kunder.ts              # 2 browsere, kun login + vælg profil
 *   npx tsx scripts/4-parallel-kunder.ts --workers 3  # 3 browsere
 *   npx tsx scripts/4-parallel-kunder.ts --moms      # + kør moms (1 kvittering) i hver
 *   npx tsx scripts/4-parallel-kunder.ts --headless
 */

import { launchBrowser, loadCredentials } from "./helpers/browser"
import { login } from "./helpers/login"
import { vaelgProfil } from "./helpers/vaelg-profil"
import { runModule } from "./helpers/module-runner"
import { momsKvitteringer } from "./modules/moms-kvitteringer"
import type { Kunde } from "./helpers/browser"

function parseArgs(): { workers: number; headless: boolean; runMoms: boolean } {
  const args = process.argv.slice(2)
  let workers = 2
  let headless = false
  let runMoms = false
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--workers" && args[i + 1]) {
      workers = Math.max(1, parseInt(args[++i], 10) || 2)
    }
    if (args[i] === "--headless") headless = true
    if (args[i] === "--moms") runMoms = true
  }
  return { workers, headless, runMoms }
}

function log(cvr: string, msg: string) {
  console.log(`[${cvr}] ${msg}`)
}

async function runOneKunde(
  kunde: Kunde,
  revisor: { cvr: string; tastselvKode: string; navn: string },
  headless: boolean,
  runMoms: boolean,
): Promise<{ cvr: string; ok: boolean; error?: string }> {
  log(kunde.cvr, `Starter browser (${kunde.navn})...`)
  const { browser, page } = await launchBrowser(headless)

  try {
    log(kunde.cvr, "Login...")
    await login(page, revisor)
    log(kunde.cvr, "Vælger profil...")
    await vaelgProfil(page, kunde)
    log(kunde.cvr, "På kundens forside.")

    if (runMoms) {
      log(kunde.cvr, "Kører moms (1 kvittering)...")
      await runModule(page, momsKvitteringer, { maxIterations: 1, kundeCvr: kunde.cvr })
      log(kunde.cvr, "Moms færdig.")
    }

    return { cvr: kunde.cvr, ok: true }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    log(kunde.cvr, `FEJL: ${msg}`)
    return { cvr: kunde.cvr, ok: false, error: msg }
  } finally {
    await browser.close()
    log(kunde.cvr, "Browser lukket.")
  }
}

async function main() {
  const { workers, headless, runMoms } = parseArgs()
  const creds = await loadCredentials()

  const kunderToRun = creds.kunder.slice(0, workers)
  if (kunderToRun.length < workers) {
    console.warn(
      `\nAdvarsel: Kun ${kunderToRun.length} kunder i data/skat-credentials.json – kører ${kunderToRun.length} browser(e).`,
    )
  }

  console.log(`\n=== SKAT parallel test ===`)
  console.log(`Revisor: ${creds.revisor.navn}`)
  console.log(`Browsere: ${kunderToRun.length} (--workers ${workers})`)
  console.log(`Moms: ${runMoms ? "ja (1 kvittering per kunde)" : "nej"}`)
  console.log(`Headless: ${headless}\n`)

  const start = Date.now()
  const results = await Promise.all(
    kunderToRun.map((k) =>
      runOneKunde(k, creds.revisor, headless, runMoms),
    ),
  )
  const elapsed = ((Date.now() - start) / 1000).toFixed(1)

  const ok = results.filter((r) => r.ok).length
  const failed = results.filter((r) => !r.ok)
  console.log(`\n=== Færdig på ${elapsed}s ===`)
  console.log(`OK: ${ok}/${results.length}`)
  if (failed.length > 0) {
    failed.forEach((r) => console.log(`  ${r.cvr}: ${r.error}`))
  }
}

main()
