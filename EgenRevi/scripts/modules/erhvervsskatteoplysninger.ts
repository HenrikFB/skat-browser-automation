import type { Page } from "playwright"
import type { ModuleOptions, ModuleResult } from "../helpers/module-runner"
import fs from "fs/promises"
import path from "path"

const MODULE_NAME = "Erhvervsskatteoplysninger"

async function navigateToSkatForSelskaber(page: Page): Promise<void> {
  console.log(`[SKAT-OPL] Step 1: Klikker "Skat for selskaber m.fl." fra forsiden...`)
  await page.click('a[href*="transport?id=skat"]')
  await page.waitForURL("**/transport?id=skat**", { timeout: 15_000 })
  console.log(`[SKAT-OPL] På "Skat for selskaber": ${page.url()}`)
}

async function navigateToSkatteoplysninger(page: Page): Promise<void> {
  console.log(`[SKAT-OPL] Step 2: Klikker "Skatteoplysninger"...`)
  await page.click('a[href*="transport?id=skatteoplysninger"]')
  await page.waitForURL("**/transport?id=skatteoplysninger**", { timeout: 15_000 })

  console.log(`[SKAT-OPL] Step 3: Klikker "Se skatteoplysninger"...`)
  // Linket har target="_blank" – fjern det så navigationen sker i samme fane
  await page.$eval('a[href*="skattemappen"]', (el) => el.removeAttribute("target"))
  await page.click('a[href*="skattemappen"]')
  await page.waitForURL("**/r75virk/r75**", { timeout: 30_000 })
  console.log(`[SKAT-OPL] På skatteoplysninger-oversigten: ${page.url()}`)
}

async function selectIndkomstaar(page: Page, aar: number): Promise<void> {
  console.log(`[SKAT-OPL] Vælger indkomstår: ${aar}`)
  await page.selectOption('select[name="indkaar"]', String(aar))
  await page.waitForLoadState("domcontentloaded")
  await page.waitForSelector('select[name="indkaar"]', { timeout: 15_000 })
  console.log(`[SKAT-OPL] Indkomstår ${aar} valgt`)
}

async function clickVisAlle(page: Page): Promise<void> {
  console.log(`[SKAT-OPL] Klikker "Alle nedenstående grupper..."`)
  await page.click('a.menupkt[onclick*="postform"]')
  await page.waitForLoadState("domcontentloaded")
  await page.waitForTimeout(2000)
  console.log(`[SKAT-OPL] Skatteoplysninger indlæst: ${page.url()}`)
}

async function clickTilbage(page: Page): Promise<void> {
  console.log(`[SKAT-OPL] Klikker "Tilbage"...`)
  await page.click('a[onclick*="posthref"]')
  await page.waitForLoadState("domcontentloaded")
  await page.waitForSelector('select[name="indkaar"]', { timeout: 15_000 })
  console.log(`[SKAT-OPL] Tilbage på årsvalg-siden`)
}

async function ensureOutputDir(kundeCvr: string): Promise<string> {
  const dir = path.join(process.cwd(), "data", "skatteoplysninger", kundeCvr)
  await fs.mkdir(dir, { recursive: true })
  return dir
}

async function savePdf(
  page: Page,
  outputDir: string,
  aar: number,
): Promise<string> {
  const filename = `skatteoplysninger-${aar}.pdf`
  const filepath = path.join(outputDir, filename)

  await page.pdf({
    path: filepath,
    format: "A4",
    printBackground: true,
    margin: { top: "10mm", bottom: "10mm", left: "10mm", right: "10mm" },
  })

  console.log(`[SKAT-OPL] PDF gemt: ${filepath}`)
  return filepath
}

async function saveScreenshot(
  page: Page,
  outputDir: string,
  aar: number,
): Promise<string> {
  const filename = `skatteoplysninger-${aar}.png`
  const filepath = path.join(outputDir, filename)

  await page.screenshot({ path: filepath, fullPage: true })

  console.log(`[SKAT-OPL] Screenshot gemt: ${filepath}`)
  return filepath
}

export async function erhvervsskatteoplysninger(
  page: Page,
  options: ModuleOptions,
): Promise<ModuleResult> {
  const result: ModuleResult = {
    moduleName: MODULE_NAME,
    itemsProcessed: 0,
    errors: [],
  }

  const config = options.moduleConfig ?? {}
  const indkomstaar = (config.indkomstaar as number[]) ?? [new Date().getFullYear()]
  const exportFormat = (config.exportFormat as string) ?? "pdf"

  const kundeCvr = options.kundeCvr ?? "ukendt"
  const outputDir = await ensureOutputDir(kundeCvr)

  await navigateToSkatForSelskaber(page)
  await navigateToSkatteoplysninger(page)

  for (let i = 0; i < indkomstaar.length; i++) {
    const aar = indkomstaar[i]
    console.log(`\n[SKAT-OPL] --- Indkomstår ${aar} (${i + 1}/${indkomstaar.length}) ---`)

    try {
      await selectIndkomstaar(page, aar)
      await clickVisAlle(page)

      try {
        if (exportFormat === "pdf") {
          await savePdf(page, outputDir, aar)
        } else {
          await saveScreenshot(page, outputDir, aar)
        }
        result.itemsProcessed++
      } catch (exportErr) {
        const msg = `Eksport fejlede for ${aar}: ${exportErr}`
        console.warn(`[SKAT-OPL] ADVARSEL: ${msg}`)
        console.log(`[SKAT-OPL] (PDF kræver headless mode – springer over i headed mode)`)
        result.errors.push(msg)
        result.itemsProcessed++
      }

      if (i < indkomstaar.length - 1) {
        await clickTilbage(page)
      }
    } catch (err) {
      const msg = `Fejl ved indkomstår ${aar}: ${err}`
      console.error(`[SKAT-OPL] FEJL: ${msg}`)
      result.errors.push(msg)

      try {
        if (!page.url().includes("/r75virk/r75")) {
          console.log(`[SKAT-OPL] Forsøger at navigere tilbage...`)
          await page.goBack({ waitUntil: "domcontentloaded" })
          await page.waitForSelector('select[name="indkaar"]', { timeout: 10_000 })
        }
      } catch {
        console.error(`[SKAT-OPL] Kunne ikke returnere til årsvalg – stopper loop`)
        break
      }
    }
  }

  return result
}
