import type { Page } from "playwright"
import type { Revisor } from "./browser"

const LOGIN_URL = "https://pdcs.skat.dk/dcs-atn-gateway/login/tsk"
const SELECT_PROFILE_URL = "https://pdcs.skat.dk/dcs-atn-gateway/verify/select_profile"

export async function login(page: Page, revisor: Revisor): Promise<void> {
  console.log(`[LOGIN] Navigerer til ${LOGIN_URL}`)
  await page.goto(LOGIN_URL, { waitUntil: "domcontentloaded" })

  console.log(`[LOGIN] Udfylder CVR: ${revisor.cvr}`)
  await page.fill("input#cvr", revisor.cvr)

  console.log(`[LOGIN] Udfylder TastSelv-kode`)
  await page.fill("input#mm_tastselvKode", revisor.tastselvKode)

  console.log(`[LOGIN] Klikker "Log på"`)
  await page.click("button#spinner-tsk-submit")

  console.log(`[LOGIN] Venter på "Vælg profil" side...`)
  await page.waitForURL(`${SELECT_PROFILE_URL}**`, { timeout: 30_000 })

  console.log(`[LOGIN] Login gennemført – nu på: ${page.url()}`)
}
