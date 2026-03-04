import type { Page } from "playwright";
import type { ModuleOptions, ModuleResult } from "../module-runner.js";
import { withRetry } from "../../util/retry.js";
import fs from "fs/promises";
import path from "path";

const MODULE_NAME = "Selskabsskat Oplysningsskema";
const LOG = "[SELSK]";
const KUNDENS_STARTSIDE_URL = "https://ntse.skat.dk/ntse-front/forside";

interface OplysningsskemaYear {
  incomeYear: number;
  status: string;
  statusNormalized: "Indberettet" | "Ikke indberettet";
  periode: string;
  frist: string;
  gemt: string;
  gemtAf: string;
}

function normalizeStatus(raw: string): "Indberettet" | "Ikke indberettet" {
  const lower = raw.toLowerCase().trim();
  if (lower.startsWith("indberettet")) return "Indberettet";
  return "Ikke indberettet";
}

// Step 1: Forside -> Skat for selskaber m.fl.
async function navigateToSkatForSelskaber(page: Page): Promise<void> {
  console.log(`${LOG} Step 1: Klikker "Skat for selskaber m.fl." fra forsiden...`);
  await page.click('a[href*="transport?id=skat"]');
  await page.waitForURL("**/transport?id=skat**", { timeout: 15_000 });
  console.log(`${LOG} På "Skat for selskaber": ${page.url()}`);
}

// Step 2: Skat for selskaber -> Selskabsskat
async function navigateToSelskabsskat(page: Page): Promise<void> {
  console.log(`${LOG} Step 2: Klikker "Selskabsskat"...`);
  await page.click('a[href*="transport?id=selskabsskat"]');
  await page.waitForURL("**/transport?id=selskabsskat**", { timeout: 15_000 });
  console.log(`${LOG} På "Selskabsskat": ${page.url()}`);
}

// Step 3: Selskabsskat -> DIAS (cross-domain, target=_blank link)
async function navigateToDias(page: Page): Promise<void> {
  console.log(`${LOG} Step 3: Klikker "Selskabsskat" (DIAS-link)...`);
  await page.$eval(
    'a[href*="dias.skat.dk"][href*="welcome"]',
    (el) => el.removeAttribute("target"),
  );
  await page.click('a[href*="dias.skat.dk"][href*="welcome"]');
  await page.waitForURL("**/diasportlet/**", { timeout: 30_000 });
  console.log(`${LOG} På DIAS: ${page.url()}`);
}

// Step 4: DIAS welcome -> Oplysningsskema
async function navigateToOplysningsskema(page: Page): Promise<void> {
  console.log(`${LOG} Step 4: Klikker "Oplysningsskema" i venstremenuen...`);
  await page.click('a[href*="portlets/taxReturn/flows"][title="Oplysningsskema"]');
  await page.waitForURL("**/taxReturn/flows**", { timeout: 30_000 });
  await page.waitForSelector("select#incomeYear", { timeout: 15_000 });
  console.log(`${LOG} På Oplysningsskema: ${page.url()}`);
}

async function getAvailableYears(page: Page): Promise<number[]> {
  return page.$$eval(
    "select#incomeYear option",
    (els) =>
      els
        .map((el) => Number(el.getAttribute("value")))
        .filter((v) => !isNaN(v)),
  );
}

async function selectIncomeYear(page: Page, year: number): Promise<void> {
  console.log(`${LOG} Vælger indkomstår: ${year}`);

  // select2 hides the real <select>, so we set value via JS + trigger change
  await page.evaluate((y) => {
    const sel = document.querySelector<HTMLSelectElement>("select#incomeYear");
    if (sel) {
      sel.value = String(y);
      sel.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }, year);

  // Click "Skift visning"
  await page.click("input#submit");
  await page.waitForLoadState("domcontentloaded");
  await page.waitForSelector("#taxReturnInfo", { timeout: 30_000 });
  await page.waitForTimeout(1_500);
  console.log(`${LOG} Indkomstår ${year} valgt`);
}

async function scrapeYearData(page: Page, year: number): Promise<OplysningsskemaYear> {
  const status = await page
    .locator("#taxReturnStateFieldValue0")
    .textContent()
    .then((t) => (t ?? "-").trim())
    .catch(() => "-");

  const startDate = await page
    .locator("#titelStartDate0")
    .textContent()
    .then((t) => (t ?? "").trim())
    .catch(() => "");

  const endDate = await page
    .locator("#titelEndDate0")
    .textContent()
    .then((t) => (t ?? "").trim())
    .catch(() => "");

  const frist = await page
    .locator("#taxReturnDeadlineFieldValue0")
    .textContent()
    .then((t) => (t ?? "-").trim())
    .catch(() => "-");

  const gemt = await page
    .locator("#taxReturnSavedDateFieldValue0")
    .textContent()
    .then((t) => (t ?? "-").trim())
    .catch(() => "-");

  const gemtAf = await page
    .locator("#taxReturnSavedByFieldValue0")
    .textContent()
    .then((t) => (t ?? "-").trim())
    .catch(() => "-");

  const periode = startDate && endDate ? `${startDate} - ${endDate}` : "-";

  return {
    incomeYear: year,
    status,
    statusNormalized: normalizeStatus(status),
    periode,
    frist,
    gemt,
    gemtAf,
  };
}

async function ensureOutputDir(kundeCvr: string): Promise<string> {
  const dir = path.join(process.cwd(), "data", "selskabsskat", kundeCvr);
  await fs.mkdir(dir, { recursive: true });
  return dir;
}

async function saveResults(
  outputDir: string,
  data: OplysningsskemaYear[],
): Promise<string> {
  const filepath = path.join(outputDir, "oplysningsskema.json");
  await fs.writeFile(filepath, JSON.stringify(data, null, 2));
  console.log(`${LOG} JSON gemt: ${filepath}`);
  return filepath;
}

export async function selskabsskatOplysningsskema(
  page: Page,
  options: ModuleOptions,
): Promise<ModuleResult> {
  const result: ModuleResult = {
    moduleName: MODULE_NAME,
    itemsProcessed: 0,
    errors: [],
  };

  const kundeCvr = options.kundeCvr ?? "ukendt";
  const outputDir = await ensureOutputDir(kundeCvr);
  const yearResults: OplysningsskemaYear[] = [];

  await withRetry(
    async () => {
      await navigateToSkatForSelskaber(page);
      await navigateToSelskabsskat(page);
      await navigateToDias(page);
      await navigateToOplysningsskema(page);
    },
    {
      label: "SELSK navigation",
      page,
      recoveryUrl: KUNDENS_STARTSIDE_URL,
    },
  );

  const availableYears = await getAvailableYears(page);
  console.log(`${LOG} Tilgængelige indkomstår: ${availableYears.join(", ")}`);

  if (availableYears.length === 0) {
    result.errors.push("Ingen indkomstår fundet i dropdown");
    await page.goto(KUNDENS_STARTSIDE_URL, { waitUntil: "domcontentloaded" });
    return result;
  }

  for (let i = 0; i < availableYears.length; i++) {
    const year = availableYears[i];
    console.log(`\n${LOG} --- Indkomstår ${year} (${i + 1}/${availableYears.length}) ---`);

    try {
      await withRetry(
        async () => {
          await selectIncomeYear(page, year);
          const data = await scrapeYearData(page, year);
          yearResults.push(data);
          result.itemsProcessed++;

          console.log(`${LOG}   Status: ${data.status} -> ${data.statusNormalized}`);
          console.log(`${LOG}   Periode: ${data.periode}`);
          console.log(`${LOG}   Frist: ${data.frist}`);
        },
        { label: `SELSK indkomstår ${year}`, page },
      );
    } catch (err) {
      const msg = `Fejl ved indkomstår ${year}: ${err}`;
      console.error(`${LOG} FEJL: ${msg}`);
      result.errors.push(msg);
    }
  }

  await saveResults(outputDir, yearResults);

  // Navigate back to SKAT kundens startside so the module-runner can proceed
  console.log(`${LOG} Navigerer tilbage til kundens startside...`);
  await page.goto(KUNDENS_STARTSIDE_URL, { waitUntil: "domcontentloaded" });

  return result;
}
