import type { Page } from "playwright";
import type { ModuleOptions, ModuleResult } from "../module-runner.js";
import { withRetry } from "../../util/retry.js";
import fs from "fs/promises";
import path from "path";

const MODULE_NAME = "Moms Kvitteringer";

async function navigateToKvitteringTable(page: Page): Promise<void> {
  console.log(`[MOMS] Step 1: Klikker "Moms" fra forsiden...`);
  await page.click('a[href="/ntse-front/public/transport?id=moms"]');
  await page.waitForURL("**/transport?id=moms**", { timeout: 15_000 });

  console.log(`[MOMS] Step 2: Klikker "Momsindberetning"...`);
  await page.click('a[href="/ntse-front/public/transport?id=NationalMoms"]');
  await page.waitForURL("**/transport?id=NationalMoms**", { timeout: 15_000 });

  console.log(`[MOMS] Step 3: Klikker "Se kvitteringer og tidligere indberetninger"...`);
  await page.click('a[href="/ntse-front/protected/external/moms/forespoerg"]');
  await page.waitForURL("**/moms/forespoerg**", { timeout: 15_000 });

  console.log(`[MOMS] På kvittering-tabellen: ${page.url()}`);
}

async function ensureOutputDir(kundeCvr: string): Promise<string> {
  const dir = path.join(process.cwd(), "data", "kvitteringer", kundeCvr);
  await fs.mkdir(dir, { recursive: true });
  return dir;
}

async function saveKvitteringPdf(
  page: Page,
  outputDir: string,
  index: number,
  periodLabel: string,
): Promise<string> {
  const safePeriod = periodLabel.replace(/\s+/g, "").replace(/\//g, "-");
  const filename = `kvittering-${index + 1}-${safePeriod}.pdf`;
  const filepath = path.join(outputDir, filename);

  await page.pdf({
    path: filepath,
    format: "A4",
    printBackground: true,
    margin: { top: "10mm", bottom: "10mm", left: "10mm", right: "10mm" },
  });

  console.log(`[MOMS]   PDF gemt: ${filepath}`);
  return filepath;
}

export async function momsKvitteringer(
  page: Page,
  options: ModuleOptions,
): Promise<ModuleResult> {
  const result: ModuleResult = {
    moduleName: MODULE_NAME,
    itemsProcessed: 0,
    errors: [],
  };

  await withRetry(() => navigateToKvitteringTable(page), {
    label: "MOMS navigation",
    page,
    recoveryUrl: "https://ntse.skat.dk/ntse-front/forside",
  });

  const visButtons = page.locator("table.table-bordered tbody button.ikon-se");
  const totalRows = await visButtons.count();

  console.log(`[MOMS] Fandt ${totalRows} kvitteringer i tabellen`);

  if (totalRows === 0) {
    console.log(`[MOMS] Ingen kvitteringer at behandle`);
    return result;
  }

  const iterations = Math.min(totalRows, options.maxIterations);
  console.log(`[MOMS] Behandler ${iterations} af ${totalRows} (max: ${options.maxIterations})\n`);

  let kundeCvr = options.kundeCvr;
  if (!kundeCvr) {
    const kundeCvrEl = page.locator("table.table-bordered tbody tr td:nth-child(4)");
    kundeCvr = "ukendt";
    if ((await kundeCvrEl.count()) > 0) {
      kundeCvr = ((await kundeCvrEl.first().textContent()) ?? "ukendt").trim();
    }
  }

  const outputDir = await ensureOutputDir(kundeCvr);

  for (let i = 0; i < iterations; i++) {
    console.log(`[MOMS] --- Kvittering ${i + 1}/${iterations} ---`);

    try {
      await withRetry(
        async () => {
          await page.waitForSelector("table.table-bordered tbody button.ikon-se", {
            timeout: 15_000,
          });

          const buttons = page.locator("table.table-bordered tbody button.ikon-se");
          const btn = buttons.nth(i);
          const title = (await btn.getAttribute("title")) ?? "";
          console.log(`[MOMS]   Åbner: "${title}"`);
          await btn.click();

          await page.waitForSelector("#tilbageButtonID", { timeout: 15_000 });
          console.log(`[MOMS]   Kvittering indlæst: ${page.url()}`);

          const periodEl = page.locator(".form-group .text-right").first();
          const periodLabel = ((await periodEl.textContent()) ?? `${i}`).trim();

          try {
            await saveKvitteringPdf(page, outputDir, i, periodLabel);
          } catch (pdfErr) {
            const msg = `PDF-generering fejlede for kvittering ${i + 1}: ${pdfErr}`;
            console.warn(`[MOMS]   ADVARSEL: ${msg}`);
            console.log(`[MOMS]   (PDF kræver headless mode – springer over i headed mode)`);
            result.errors.push(msg);
          }

          console.log(`[MOMS]   Klikker "Afslut"...`);
          await page.click("button#tilbageButtonID");

          await page.waitForSelector("table.table-bordered", { timeout: 15_000 });
          console.log(`[MOMS]   Tilbage på tabellen\n`);

          result.itemsProcessed++;
        },
        {
          label: `MOMS kvittering ${i + 1}`,
          page,
          recoveryUrl: "https://ntse.skat.dk/ntse-front/protected/external/moms/forespoerg",
        },
      );
    } catch (err) {
      const msg = `Fejl ved kvittering ${i + 1}: ${err}`;
      console.error(`[MOMS]   FEJL: ${msg}`);
      result.errors.push(msg);

      try {
        const isOnTable = page.url().includes("/moms/forespoerg");
        if (!isOnTable) {
          console.log(`[MOMS]   Forsøger at navigere tilbage til tabellen...`);
          await page.goBack({ waitUntil: "domcontentloaded" });
          await page.waitForSelector("table.table-bordered", { timeout: 10_000 });
        }
      } catch {
        console.error(`[MOMS]   Kunne ikke returnere til tabellen – stopper loop`);
        break;
      }
    }
  }

  return result;
}
