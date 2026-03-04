import type { Page } from "playwright";

const KUNDENS_STARTSIDE_URL = "https://ntse.skat.dk/ntse-front/forside";

const MODULE_LINK_MAP: Record<string, { selector: string; label: string }> = {
  erhvervsskatteoplysninger: {
    selector: 'a[href*="transport?id=skat"]',
    label: "Skat for selskaber m.fl.",
  },
  momskvitteringer: {
    selector: 'a[href*="transport?id=moms"]',
    label: "Moms",
  },
  selskabsskat: {
    selector: 'a[href*="transport?id=skat"]',
    label: "Skat for selskaber m.fl.",
  },
};

export interface ModuleAvailability {
  available: boolean;
  reason?: string;
}

export async function checkModuleAvailable(
  page: Page,
  moduleName: string,
): Promise<ModuleAvailability> {
  const mapping = MODULE_LINK_MAP[moduleName];
  if (!mapping) {
    return { available: true };
  }

  await ensureKundensStartside(page);

  const link = page.locator(mapping.selector);
  const count = await link.count();

  if (count === 0) {
    const reason = `Kunden har ikke adgang til "${mapping.label}" (link ikke fundet på forsiden)`;
    console.log(`[NAV] Modul "${moduleName}" ikke tilgængeligt: ${reason}`);
    return { available: false, reason };
  }

  return { available: true };
}

export async function ensureKundensStartside(page: Page): Promise<void> {
  const current = page.url();
  if (current.includes("/ntse-front/forside")) {
    console.log("[NAV] Allerede på kundens startside");
    return;
  }

  console.log("[NAV] Navigerer til kundens startside...");
  await page.goto(KUNDENS_STARTSIDE_URL, { waitUntil: "domcontentloaded" });
  await page.waitForURL("**/ntse-front/forside**", { timeout: 30_000 });
  console.log(`[NAV] Nu på kundens startside: ${page.url()}`);
}
