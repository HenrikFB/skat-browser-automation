import type { Page } from "playwright"

export const KUNDENS_STARTSIDE_URL = "https://ntse.skat.dk/ntse-front/forside"

export async function ensureKundensStartside(page: Page): Promise<void> {
  const current = page.url()
  if (current.includes("/ntse-front/forside")) {
    console.log(`[NAV] Allerede på kundens startside`)
    return
  }

  console.log(`[NAV] Navigerer til kundens startside...`)
  await page.goto(KUNDENS_STARTSIDE_URL, { waitUntil: "domcontentloaded" })
  await page.waitForURL("**/ntse-front/forside**", { timeout: 30_000 })
  console.log(`[NAV] Nu på kundens startside: ${page.url()}`)
}
