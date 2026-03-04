import type { Page } from "playwright"
import type { Kunde } from "./browser"

export async function vaelgProfil(page: Page, kunde: Kunde): Promise<void> {
  const searchDigits = kunde.cvr.substring(0, 4)

  console.log(`[VÆLG PROFIL] Søger med de første 4 cifre: ${searchDigits}`)
  await page.fill("input#cvr", searchDigits)

  console.log(`[VÆLG PROFIL] Klikker søg`)
  await page.click("button#search")

  console.log(`[VÆLG PROFIL] Venter på dropdown med kunder...`)
  await page.waitForSelector("#clientNr_chosen", { timeout: 15_000 })

  console.log(`[VÆLG PROFIL] Åbner Chosen.js dropdown`)
  await page.click("#clientNr_chosen")

  console.log(`[VÆLG PROFIL] Vælger kunde: ${kunde.cvr}, ${kunde.navn}`)
  await page.waitForSelector("#clientNr_chosen .chosen-results li", { timeout: 10_000 })
  const option = page.locator(
    "#clientNr_chosen .chosen-results li",
  ).filter({ hasText: kunde.cvr })
  await option.click()

  console.log(`[VÆLG PROFIL] Klikker "Vælg profil"`)
  await page.click("button#selectProfileSubmit")

  console.log(`[VÆLG PROFIL] Venter på kundens forside...`)
  await page.waitForURL("**/ntse-front/forside**", { timeout: 30_000 })

  await acceptCookiesIfVisible(page)

  console.log(`[VÆLG PROFIL] Profil valgt – nu på: ${page.url()}`)
}

/** Hvis cookie-banneren "Vi bruger cookies" vises, klik "Acceptér". */
export async function acceptCookiesIfVisible(page: Page): Promise<void> {
  // Cookie-banneren indlæses ofte via eksternt script – giv den et øjeblik
  await page.waitForTimeout(1_500)

  const acceptButton = page.getByRole("button", { name: "Acceptér" })
  try {
    await acceptButton.waitFor({ state: "visible", timeout: 15_000 })
    console.log(`[VÆLG PROFIL] Cookie-banner vist – klikker "Acceptér"`)
    await acceptButton.click()
    await page.waitForTimeout(500)
  } catch {
    console.log(`[VÆLG PROFIL] Ingen cookie-banner vist (eller allerede accepteret)`)
  }
}
