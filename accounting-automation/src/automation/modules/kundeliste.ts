import type { Page, Frame } from "playwright";
import fs from "fs/promises";
import path from "path";

const LOG = "[KUNDELISTE]";
const SELECT_PROFILE_URL =
  "https://pdcs.skat.dk/dcs-atn-gateway/verify/select_profile";
const FORSIDE_URL_FRAGMENT = "ntse-front/forside";

const FIRM_CVR = "12345678";
const FIRM_SEARCH_PREFIX = "1234";

export interface Klient {
  cvr: string;
  navn: string;
}

export interface KundelisteResult {
  success: boolean;
  clientCount: number;
  errors: string[];
  outputPath: string;
}

async function switchToOwnFirm(page: Page): Promise<string> {
  console.log(`${LOG} Step 1: Navigerer til profilvælger...`);
  await page.goto(SELECT_PROFILE_URL, { waitUntil: "networkidle" });

  console.log(`${LOG} Venter på CVR-søgefelt...`);
  await page.waitForSelector("input#cvr", { timeout: 30_000 });

  console.log(`${LOG} Udfylder CVR-søgning med: ${FIRM_SEARCH_PREFIX}`);
  await page.fill("input#cvr", FIRM_SEARCH_PREFIX);
  await page.click("button#search");

  console.log(`${LOG} Venter på klient-dropdown...`);
  await page.waitForSelector("#clientNr_chosen", { timeout: 15_000 });

  console.log(`${LOG} Vælger "Egen virksomhed" og klikker Vælg profil...`);
  await page.click("button#selectProfileSubmit");
  await page.waitForURL(`**/${FORSIDE_URL_FRAGMENT}**`, { timeout: 30_000 });

  await acceptCookiesIfVisible(page);

  console.log(`${LOG} På firmaets forside: ${page.url()}`);
  return FIRM_CVR;
}

async function acceptCookiesIfVisible(page: Page): Promise<void> {
  await page.waitForTimeout(1_500);
  const btn = page.getByRole("button", { name: "Acceptér" });
  try {
    await btn.waitFor({ state: "visible", timeout: 5_000 });
    await btn.click();
    console.log(`${LOG} Cookie-banner accepteret`);
    await page.waitForTimeout(500);
  } catch {
    console.log(`${LOG} Intet cookie-banner fundet (allerede accepteret)`);
  }
}

async function navigateToKlientoversigt(page: Page): Promise<void> {
  // Step 2: Forside -> Profil- og kontaktoplysninger
  console.log(`${LOG} Step 2: Klikker "Profil- og kontaktoplysninger"...`);
  await page.click('a[href*="transport?id=profil"]');
  await page.waitForURL("**/transport?id=profil**", { timeout: 15_000 });
  console.log(`${LOG} På profil-siden: ${page.url()}`);

  // Step 3: Profil -> Rettigheder og adgange til TastSelv
  console.log(
    `${LOG} Step 3: Klikker "Rettigheder og adgange til TastSelv"...`,
  );
  await page.click('a[href*="transport?id=rettighedertiltastselv"]');
  await page.waitForURL("**/transport?id=rettighedertiltastselv**", {
    timeout: 15_000,
  });
  console.log(`${LOG} På rettigheder-siden: ${page.url()}`);

  // Step 4: Rettigheder -> Se klientoversigt
  console.log(`${LOG} Step 4: Klikker "Se klientoversigt"...`);
  await page.click('a[href*="content?id=frame:2FAKlientoversigt"]');
  await page.waitForURL("**/content?id=frame*Klientoversigt**", {
    timeout: 15_000,
  });
  console.log(`${LOG} På klientoversigt-siden: ${page.url()}`);
}

async function getKlientFrame(page: Page): Promise<Frame> {
  // The klientoversigt content is inside an iframe with URL containing "dcs-front"
  await page.waitForSelector("iframe", { timeout: 15_000 });

  const frame = page.frames().find((f) => f.url().includes("dcs-front"));
  if (!frame) {
    throw new Error(
      "Kunne ikke finde klient-iframe (dcs-front)",
    );
  }

  await frame.waitForSelector("table.stripes tbody tr", { timeout: 15_000 });
  return frame;
}

async function scrapeCurrentPage(frame: Frame): Promise<Klient[]> {
  return frame.$$eval("table.stripes tbody tr", (rows) =>
    rows
      .map((row) => {
        const cells = row.querySelectorAll("td");
        if (cells.length < 3) return null;
        const cvrLink = cells[1]?.querySelector("a");
        const navnLink = cells[2]?.querySelector("a");
        if (!cvrLink || !navnLink) return null;
        return {
          cvr: (cvrLink.textContent ?? "").trim(),
          navn: (navnLink.textContent ?? "").trim(),
        };
      })
      .filter((item): item is { cvr: string; navn: string } => item !== null),
  );
}

async function scrapeAllClients(page: Page): Promise<Klient[]> {
  const frame = await getKlientFrame(page);
  const allClients: Klient[] = [];
  let pageNum = 1;

  while (true) {
    console.log(`${LOG} Scraper side ${pageNum}...`);
    const clients = await scrapeCurrentPage(frame);
    allClients.push(...clients);
    console.log(
      `${LOG}   Fandt ${clients.length} klienter (total: ${allClients.length})`,
    );

    const nextLink = await frame.$("a.pager-btn-next");
    if (!nextLink) {
      console.log(`${LOG} Ingen "Næste"-knap, færdig med pagination.`);
      break;
    }

    await nextLink.click();
    await frame.waitForSelector("table.stripes tbody tr", { timeout: 15_000 });
    await frame.waitForTimeout(500);
    pageNum++;
  }

  return allClients;
}

async function saveKundeliste(clients: Klient[]): Promise<string> {
  const dir = path.join(process.cwd(), "data", "kundeliste");
  await fs.mkdir(dir, { recursive: true });
  const filepath = path.join(dir, "klienter.json");
  await fs.writeFile(filepath, JSON.stringify(clients, null, 2));
  console.log(`${LOG} JSON gemt: ${filepath} (${clients.length} klienter)`);
  return filepath;
}

export async function runKundeliste(page: Page): Promise<KundelisteResult> {
  const result: KundelisteResult = {
    success: false,
    clientCount: 0,
    errors: [],
    outputPath: "",
  };

  try {
    const firmCvr = await switchToOwnFirm(page);
    console.log(`${LOG} Skiftet til egen virksomhed: ${firmCvr}`);

    await navigateToKlientoversigt(page);

    const clients = await scrapeAllClients(page);
    result.clientCount = clients.length;

    const filepath = await saveKundeliste(clients);
    result.outputPath = filepath;
    result.success = true;

    console.log(
      `\n${LOG} Kundeliste afsluttet: ${clients.length} klienter gemt`,
    );
  } catch (err) {
    const msg = `Kundeliste fejlede: ${err}`;
    console.error(`${LOG} ${msg}`);
    result.errors.push(msg);
  }

  return result;
}
