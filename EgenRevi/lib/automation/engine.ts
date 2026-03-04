import { chromium, type Browser, type BrowserContext, type Page } from "playwright"
import fs from "fs/promises"
import path from "path"

import { configManager } from "../config"
import { jobRepository, customerRepository, resultRepository } from "../repositories"
import { moduleConfigManager } from "../modules/config-manager"
import { getModule } from "../modules"
import { audit } from "../audit"
import type { ModulNavn } from "../types"

import { vaelgProfil } from "../../scripts/helpers/vaelg-profil"
import { runModule } from "../../scripts/helpers/module-runner"
import { mitidLogin } from "../../scripts/mitid-test/mitid-login"
import { getSkatModule } from "./module-map"

const SESSION_DIR = path.join(process.cwd(), "data", "sessions")
const SESSION_PATH = path.join(SESSION_DIR, "shared-session.json")
const SELECT_PROFILE_URL = "https://pdcs.skat.dk/dcs-atn-gateway/verify/select_profile"

async function sessionFileExists(): Promise<boolean> {
  try {
    await fs.access(SESSION_PATH)
    return true
  } catch {
    return false
  }
}

async function saveSession(context: BrowserContext): Promise<void> {
  await fs.mkdir(SESSION_DIR, { recursive: true })
  await context.storageState({ path: SESSION_PATH })
  console.log(`[ENGINE] Session gemt: ${SESSION_PATH}`)
}

export class AutomationEngine {
  async run(
    jobId: string,
    modules: ModulNavn[],
    customerCvrs: string[],
  ): Promise<void> {
    const appConfig = await configManager.get()

    const hasSession = await sessionFileExists()

    const browserOptions = { headless: false, slowMo: 50 }
    const contextOptions: {
      storageState?: string
      viewport: { width: number; height: number }
      locale: string
    } = {
      viewport: { width: 1280, height: 800 },
      locale: "da-DK",
    }

    if (hasSession) {
      contextOptions.storageState = SESSION_PATH
    }

    const browser: Browser = await chromium.launch(browserOptions)
    const context: BrowserContext = await browser.newContext(contextOptions)
    const page: Page = await context.newPage()
    page.setDefaultTimeout(appConfig.timeoutMs)

    try {
      const loggedIn = await this.ensureLogin(page, jobId, hasSession)
      if (!loggedIn) {
        throw new Error("Login fejlede – kunne ikke nå 'Vælg profil' siden")
      }

      await saveSession(context)
      await jobRepository.updateStatus(jobId, "running")

      const runnableModules = modules.filter((m) => {
        const def = getModule(m)
        if (!def || def.status === "stub") return false
        return getSkatModule(m) !== null
      })

      const total = customerCvrs.length * runnableModules.length
      let completed = 0
      let failed = 0
      await jobRepository.updateProgress(jobId, { total, completed: 0, failed: 0 })

      for (let ci = 0; ci < customerCvrs.length; ci++) {
        const cvr = customerCvrs[ci]
        const customer = await customerRepository.findByCvr(cvr)
        const kundeLabel = customer ? `${customer.navn} (${cvr})` : cvr

        console.log(`\n[ENGINE] === Kunde ${ci + 1}/${customerCvrs.length}: ${kundeLabel} ===`)

        try {
          await vaelgProfil(page, { cvr, navn: customer?.navn ?? cvr })
        } catch (err) {
          const msg = `Kunne ikke vælge profil for ${cvr}: ${err}`
          console.error(`[ENGINE] ${msg}`)
          for (const mod of runnableModules) {
            const taskId = `${cvr}:${mod}`
            audit.taskFailed(jobId, taskId, msg)
            failed++
            await jobRepository.updateProgress(jobId, { total, completed, failed })
          }
          continue
        }

        for (const mod of runnableModules) {
          const taskId = `${cvr}:${mod}`
          const moduleFn = getSkatModule(mod)!
          const moduleDef = getModule(mod)!

          console.log(`\n[ENGINE] --- ${moduleDef.displayName} for ${cvr} ---`)
          audit.taskStarted(jobId, taskId, mod, cvr)

          try {
            const moduleConfig = await moduleConfigManager.get(mod)
            const result = await runModule(page, moduleFn, {
              maxIterations: appConfig.defaultMaxIterations,
              kundeCvr: cvr,
              moduleConfig,
            })

            await resultRepository.create({
              jobId,
              kundeId: customer?.id ?? cvr,
              modulNavn: mod,
              data: {
                itemsProcessed: result.itemsProcessed,
                errors: result.errors,
              },
            })

            if (result.errors.length > 0 && result.itemsProcessed === 0) {
              audit.taskFailed(jobId, taskId, result.errors.join("; "))
              failed++
            } else {
              audit.taskCompleted(jobId, taskId, mod, cvr, result.itemsProcessed)
              completed++
            }
          } catch (err) {
            const msg = `Fejl i ${mod} for ${cvr}: ${err}`
            console.error(`[ENGINE] ${msg}`)
            audit.taskFailed(jobId, taskId, msg)
            failed++
          }

          await jobRepository.updateProgress(jobId, { total, completed, failed })
        }

        // Switch to next customer
        if (ci < customerCvrs.length - 1) {
          console.log(`[ENGINE] Skifter til næste kunde...`)
          await page.goto(SELECT_PROFILE_URL, { waitUntil: "domcontentloaded" })
          const url = page.url()
          if (!url.includes("select_profile")) {
            throw new Error(`Session udløbet under kørsel – redirected til ${url}`)
          }
        }
      }

      await saveSession(context)

      audit.jobCompleted(jobId, total, completed, failed)
      if (failed > 0 && completed === 0) {
        await jobRepository.updateStatus(jobId, "failed", `Alle ${failed} tasks fejlede`)
      } else if (failed > 0) {
        await jobRepository.updateStatus(jobId, "completed", `${completed}/${total} OK, ${failed} fejlede`)
      } else {
        await jobRepository.updateStatus(jobId, "completed")
      }
    } finally {
      await browser.close()
    }
  }

  /**
   * Ensures we're logged in and on the "Vælg profil" page.
   * Returns true if login succeeded, false otherwise.
   */
  private async ensureLogin(
    page: Page,
    jobId: string,
    hasSession: boolean,
  ): Promise<boolean> {
    if (hasSession) {
      console.log(`[ENGINE] Forsøger gemt session...`)
      await page.goto(SELECT_PROFILE_URL, { waitUntil: "domcontentloaded" })

      if (page.url().includes("select_profile")) {
        console.log(`[ENGINE] Session gyldig – på 'Vælg profil'`)
        return true
      }

      console.log(`[ENGINE] Session udløbet – falder tilbage til MitID`)
    }

    await jobRepository.updateStatus(jobId, "awaiting_login")
    console.log(`[ENGINE] *** Godkend MitID i browseren... ***`)

    try {
      await mitidLogin(page)
      return true
    } catch (err) {
      console.error(`[ENGINE] MitID login fejlede: ${err}`)
      return false
    }
  }
}

export const automationEngine = new AutomationEngine()
