import { type BrowserContext, type Page } from "playwright";
import { v4 as uuidv4 } from "uuid";
import fs from "node:fs/promises";
import path from "node:path";
import { launchAppContext, launchFromState } from "../browser/launcher.js";
import { getModule, getAvailableModuleNames } from "../automation/module-map.js";
import { runModule, type ModuleResult } from "../automation/module-runner.js";
import { ensureKundensStartside, checkModuleAvailable } from "../automation/navigation.js";
import { runKundeliste } from "../automation/modules/kundeliste.js";
import { startRunLogger, stopRunLogger, writeRunSummary } from "../util/run-logger.js";

const LOGIN_URL = "https://pdcs.skat.dk/dcs-atn-gateway/login/tsklogin";
const SELECT_PROFILE_URL =
  "https://pdcs.skat.dk/dcs-atn-gateway/verify/select_profile";
const SELECT_PROFILE_URL_FRAGMENT = "dcs-atn-gateway/verify/select_profile";
const FORSIDE_URL_FRAGMENT = "ntse-front/forside";
const SESSION_TIMEOUT_MS = 5 * 60 * 1000;

const SESSIONS_DIR = path.resolve("data", "sessions");

export type SessionStatus =
  | "awaiting_login"
  | "authenticated"
  | "running"
  | "ready"
  | "expired"
  | "error";

export interface JobProgress {
  total: number;
  completed: number;
  failed: number;
  skipped?: number;
  currentCustomer?: string;
  currentModule?: string;
}

export type TaskStatus = "success" | "failed" | "skipped";

export interface TaskResult {
  customerCvr: string;
  moduleName: string;
  success: boolean;
  status: TaskStatus;
  itemsProcessed: number;
  errors: string[];
}

export interface SessionState {
  id: string;
  status: SessionStatus;
  vncUrl: string;
  createdAt: number;
  customerCvr?: string;
  currentUrl?: string;
  context: BrowserContext;
  page: Page;
  progress?: JobProgress;
  results?: TaskResult[];
}

const sessions = new Map<string, SessionState>();

function isExpired(session: SessionState): boolean {
  return (
    session.status === "awaiting_login" &&
    Date.now() - session.createdAt > SESSION_TIMEOUT_MS
  );
}

function buildVncUrl(): string {
  const base = process.env.PUBLIC_URL ?? "http://localhost:6080";
  return `${base}/vnc.html?autoconnect=true&resize=scale`;
}

async function saveStorageState(session: SessionState): Promise<string> {
  await fs.mkdir(SESSIONS_DIR, { recursive: true });
  const statePath = path.join(SESSIONS_DIR, `${session.id}-state.json`);
  const state = await session.context.storageState();
  await fs.writeFile(statePath, JSON.stringify(state, null, 2));
  console.log(`[SESSION] storageState saved: ${statePath}`);
  return statePath;
}

function getStatePath(id: string): string {
  return path.join(SESSIONS_DIR, `${id}-state.json`);
}

export async function closeAllSessions(): Promise<void> {
  const closing = [...sessions.values()].map((s) => closeSession(s));
  await Promise.allSettled(closing);
  sessions.clear();
}

export async function destroySession(id: string): Promise<boolean> {
  const session = sessions.get(id);
  if (!session) return false;
  await closeSession(session);
  sessions.delete(id);
  return true;
}

export async function createSession(): Promise<SessionState> {
  await closeAllSessions();

  const context = await launchAppContext();

  const page = context.pages()[0] ?? (await context.newPage());
  page.setDefaultTimeout(30_000);

  await page.goto(LOGIN_URL, { waitUntil: "domcontentloaded" });
  await page.click("button#nemid-submit");

  const session: SessionState = {
    id: uuidv4(),
    status: "awaiting_login",
    vncUrl: buildVncUrl(),
    createdAt: Date.now(),
    context,
    page,
  };

  sessions.set(session.id, session);
  return session;
}

export async function getSession(
  id: string,
): Promise<SessionState | undefined> {
  const session = sessions.get(id);
  if (!session) return undefined;

  if (isExpired(session)) {
    session.status = "expired";
    await closeSession(session);
    return session;
  }

  if (session.status === "awaiting_login") {
    try {
      const url = session.page.url();
      if (url.includes(SELECT_PROFILE_URL_FRAGMENT)) {
        session.status = "authenticated";
        saveStorageState(session).catch((err) =>
          console.error(`[SESSION] Failed to save storageState on auth: ${err}`),
        );
      }
    } catch {
      session.status = "error";
    }
  }

  return session;
}

export async function selectProfile(
  id: string,
  cvr: string,
): Promise<SessionState> {
  const session = sessions.get(id);
  if (!session) throw new Error(`Session ${id} not found`);
  if (session.status !== "authenticated") {
    throw new Error(
      `Session ${id} is not authenticated (status: ${session.status})`,
    );
  }

  const { page } = session;
  const searchDigits = cvr.substring(0, 4);

  await page.fill("input#cvr", searchDigits);
  await page.click("button#search");
  await page.waitForSelector("#clientNr_chosen", { timeout: 15_000 });
  await page.click("#clientNr_chosen");
  await page.waitForSelector("#clientNr_chosen .chosen-results li", {
    timeout: 10_000,
  });

  const option = page
    .locator("#clientNr_chosen .chosen-results li")
    .filter({ hasText: cvr });
  await option.click();

  await page.click("button#selectProfileSubmit");
  await page.waitForURL(`**/${FORSIDE_URL_FRAGMENT}**`, { timeout: 30_000 });

  await acceptCookiesIfVisible(page);

  await saveStorageState(session);

  session.status = "ready";
  session.customerCvr = cvr;
  session.currentUrl = page.url();

  return session;
}

async function navigateToSelectProfile(page: Page): Promise<void> {
  console.log("[JOB] Navigerer til profilvælger...");
  await page.goto(SELECT_PROFILE_URL, { waitUntil: "domcontentloaded" });
  await page.waitForURL(`**/${SELECT_PROFILE_URL_FRAGMENT}**`, {
    timeout: 30_000,
  });
  console.log(`[JOB] På profilvælger: ${page.url()}`);
}

async function switchToCustomer(page: Page, cvr: string): Promise<void> {
  await navigateToSelectProfile(page);

  const searchDigits = cvr.substring(0, 4);
  console.log(`[JOB] Søger profil med: ${searchDigits}`);
  await page.fill("input#cvr", searchDigits);
  await page.click("button#search");
  await page.waitForSelector("#clientNr_chosen", { timeout: 15_000 });
  await page.click("#clientNr_chosen");
  await page.waitForSelector("#clientNr_chosen .chosen-results li", {
    timeout: 10_000,
  });

  const option = page
    .locator("#clientNr_chosen .chosen-results li")
    .filter({ hasText: cvr });
  await option.click();

  await page.click("button#selectProfileSubmit");
  await page.waitForURL(`**/${FORSIDE_URL_FRAGMENT}**`, { timeout: 30_000 });

  await acceptCookiesIfVisible(page);
  console.log(`[JOB] Skiftet til kunde ${cvr}: ${page.url()}`);
}

export async function runJob(
  id: string,
  moduleNames: string[],
  customerCvrs: string[],
  autoRetry = false,
): Promise<void> {
  const session = sessions.get(id);
  if (!session) throw new Error(`Session ${id} not found`);
  if (session.status !== "authenticated" && session.status !== "ready") {
    throw new Error(
      `Session ${id} must be authenticated to run a job (status: ${session.status})`,
    );
  }

  const validModules = moduleNames.filter((name) => getModule(name));
  if (validModules.length === 0) {
    throw new Error("No valid modules specified");
  }

  const total = customerCvrs.length * validModules.length;

  session.status = "running";
  session.progress = { total, completed: 0, failed: 0, skipped: 0 };
  session.results = [];

  const { page } = session;

  const runDir = await startRunLogger();
  console.log(`\n[JOB] ========================================`);
  console.log(`[JOB] Starter job: ${customerCvrs.length} kunder × ${validModules.length} moduler = ${total} opgaver`);
  console.log(`[JOB] Auto-retry: ${autoRetry ? "JA" : "NEJ"}`);
  console.log(`[JOB] Log-mappe: ${runDir}`);
  console.log(`[JOB] ========================================\n`);

  for (const cvr of customerCvrs) {
    console.log(`\n[JOB] ---- Kunde: ${cvr} ----`);
    session.progress.currentCustomer = cvr;

    try {
      await switchToCustomer(page, cvr);
    } catch (err) {
      console.error(`[JOB] Kunne ikke skifte til kunde ${cvr}: ${err}`);
      for (const moduleName of validModules) {
        const taskResult: TaskResult = {
          customerCvr: cvr,
          moduleName,
          success: false,
          status: "failed",
          itemsProcessed: 0,
          errors: [`Profil-skift fejlede: ${err}`],
        };
        session.results!.push(taskResult);
        session.progress.failed++;
        session.progress.completed++;
      }
      continue;
    }

    for (const moduleName of validModules) {
      session.progress.currentModule = moduleName;
      console.log(`\n[JOB] >> Kører modul: ${moduleName} for ${cvr}`);

      const availability = await checkModuleAvailable(page, moduleName);
      if (!availability.available) {
        console.log(`[JOB] Springer over ${moduleName} for ${cvr}: ${availability.reason}`);
        const taskResult: TaskResult = {
          customerCvr: cvr,
          moduleName,
          success: false,
          status: "skipped",
          itemsProcessed: 0,
          errors: [availability.reason ?? "Modul ikke tilgængeligt for denne kunde"],
        };
        session.results!.push(taskResult);
        session.progress.completed++;
        session.progress.skipped!++;
        continue;
      }

      try {
        await ensureKundensStartside(page);

        const moduleFn = getModule(moduleName)!;
        const moduleResult: ModuleResult = await runModule(page, moduleFn, {
          kundeCvr: cvr,
          maxIterations: 50,
        });

        const taskResult: TaskResult = {
          customerCvr: cvr,
          moduleName: moduleResult.moduleName,
          success: moduleResult.errors.length === 0,
          status: moduleResult.errors.length === 0 ? "success" : "failed",
          itemsProcessed: moduleResult.itemsProcessed,
          errors: moduleResult.errors,
        };
        session.results!.push(taskResult);

        if (moduleResult.errors.length > 0) {
          session.progress.failed++;
        }
      } catch (err) {
        console.error(`[JOB] Modul ${moduleName} fejlede for ${cvr}: ${err}`);
        const taskResult: TaskResult = {
          customerCvr: cvr,
          moduleName,
          success: false,
          status: "failed",
          itemsProcessed: 0,
          errors: [`${err}`],
        };
        session.results!.push(taskResult);
        session.progress.failed++;
      }

      session.progress.completed++;
    }
  }

  session.progress.currentCustomer = undefined;
  session.progress.currentModule = undefined;
  session.status = "ready";
  console.log(`\n[JOB] ========================================`);
  console.log(`[JOB] Job afsluttet: ${session.progress.completed}/${total} opgaver`);
  console.log(`[JOB] Fejlede: ${session.progress.failed}`);
  console.log(`[JOB] ========================================\n`);

  await writeRunSummary({
    sessionId: id,
    startedAt: new Date().toISOString(),
    customers: customerCvrs,
    modules: validModules,
    total,
    completed: session.progress.completed,
    failed: session.progress.failed,
    skipped: session.progress.skipped,
    results: session.results,
  });

  await stopRunLogger();

  if (autoRetry && session.progress.failed > 0) {
    console.log(`\n[JOB] Auto-retry aktiveret – kører fejlede opgaver igen...`);
    await retryFailedTasks(id);
  }
}

export async function retryFailedTasks(id: string): Promise<void> {
  const session = sessions.get(id);
  if (!session) throw new Error(`Session ${id} not found`);
  if (session.status !== "ready") {
    throw new Error(`Session must be ready to retry (status: ${session.status})`);
  }
  if (!session.results || session.results.length === 0) {
    throw new Error("No previous results to retry");
  }

  const failedTasks = session.results.filter((r) => r.status === "failed");
  if (failedTasks.length === 0) {
    console.log("[RETRY-JOB] Ingen fejlede opgaver at køre igen");
    return;
  }

  const failedByCustomer = new Map<string, string[]>();
  for (const task of failedTasks) {
    const modules = failedByCustomer.get(task.customerCvr) ?? [];
    modules.push(task.moduleName);
    failedByCustomer.set(task.customerCvr, modules);
  }

  const total = failedTasks.length;
  session.status = "running";
  session.progress = { total, completed: 0, failed: 0, skipped: 0 };

  const { page } = session;

  const runDir = await startRunLogger();
  console.log(`\n[RETRY-JOB] ========================================`);
  console.log(`[RETRY-JOB] Kører ${total} fejlede opgaver igen`);
  console.log(`[RETRY-JOB] Kunder: ${[...failedByCustomer.keys()].join(", ")}`);
  console.log(`[RETRY-JOB] Log-mappe: ${runDir}`);
  console.log(`[RETRY-JOB] ========================================\n`);

  for (const [cvr, moduleNames] of failedByCustomer) {
    console.log(`\n[RETRY-JOB] ---- Kunde: ${cvr} ----`);
    session.progress.currentCustomer = cvr;

    try {
      await switchToCustomer(page, cvr);
    } catch (err) {
      console.error(`[RETRY-JOB] Kunne ikke skifte til kunde ${cvr}: ${err}`);
      for (const moduleName of moduleNames) {
        updateRetryResult(session, cvr, moduleName, {
          success: false,
          status: "failed",
          itemsProcessed: 0,
          errors: [`Retry profil-skift fejlede: ${err}`],
        });
        session.progress.failed++;
        session.progress.completed++;
      }
      continue;
    }

    for (const moduleName of moduleNames) {
      session.progress.currentModule = moduleName;
      console.log(`\n[RETRY-JOB] >> Kører modul igen: ${moduleName} for ${cvr}`);

      const moduleKey = getModuleKey(moduleName);
      if (!moduleKey) {
        console.error(`[RETRY-JOB] Ukendt modul: ${moduleName}`);
        session.progress.completed++;
        session.progress.failed++;
        continue;
      }

      try {
        await ensureKundensStartside(page);

        const moduleFn = getModule(moduleKey)!;
        const moduleResult: ModuleResult = await runModule(page, moduleFn, {
          kundeCvr: cvr,
          maxIterations: 50,
        });

        const succeeded = moduleResult.errors.length === 0;
        updateRetryResult(session, cvr, moduleName, {
          success: succeeded,
          status: succeeded ? "success" : "failed",
          itemsProcessed: moduleResult.itemsProcessed,
          errors: moduleResult.errors,
        });

        if (!succeeded) {
          session.progress.failed++;
        }
      } catch (err) {
        console.error(`[RETRY-JOB] Modul ${moduleName} fejlede igen for ${cvr}: ${err}`);
        updateRetryResult(session, cvr, moduleName, {
          success: false,
          status: "failed",
          itemsProcessed: 0,
          errors: [`Retry fejlede: ${err}`],
        });
        session.progress.failed++;
      }

      session.progress.completed++;
    }
  }

  session.progress.currentCustomer = undefined;
  session.progress.currentModule = undefined;
  session.status = "ready";

  console.log(`\n[RETRY-JOB] ========================================`);
  console.log(`[RETRY-JOB] Retry afsluttet: ${session.progress.completed}/${total} opgaver`);
  console.log(`[RETRY-JOB] Fejlede: ${session.progress.failed}`);
  console.log(`[RETRY-JOB] ========================================\n`);

  await writeRunSummary({
    sessionId: id,
    startedAt: new Date().toISOString(),
    customers: [...failedByCustomer.keys()],
    modules: [...new Set(failedTasks.map((t) => t.moduleName))],
    total,
    completed: session.progress.completed,
    failed: session.progress.failed,
    isRetry: true,
    results: session.results,
  });

  await stopRunLogger();
}

function getModuleKey(moduleName: string): string | undefined {
  const moduleMap = getAvailableModuleNames();
  const directMatch = moduleMap.find((k) => k === moduleName);
  if (directMatch) return directMatch;

  const lowerName = moduleName.toLowerCase().replace(/\s+/g, "");
  for (const key of moduleMap) {
    if (key.toLowerCase().replace(/\s+/g, "") === lowerName) return key;
  }

  const MODULE_NAME_TO_KEY: Record<string, string> = {
    "Erhvervsskatteoplysninger": "erhvervsskatteoplysninger",
    "Moms Kvitteringer": "momskvitteringer",
    "Selskabsskat Oplysningsskema": "selskabsskat",
  };
  return MODULE_NAME_TO_KEY[moduleName];
}

function updateRetryResult(
  session: SessionState,
  cvr: string,
  moduleName: string,
  update: Pick<TaskResult, "success" | "status" | "itemsProcessed" | "errors">,
): void {
  if (!session.results) return;

  const existing = session.results.find(
    (r) => r.customerCvr === cvr && r.moduleName === moduleName && r.status === "failed",
  );

  if (existing) {
    existing.success = update.success;
    existing.status = update.status;
    existing.itemsProcessed = update.itemsProcessed;
    existing.errors = update.errors;
  }
}

export async function runKundelisteJob(id: string): Promise<void> {
  const session = sessions.get(id);
  if (!session) throw new Error(`Session ${id} not found`);
  if (session.status !== "authenticated" && session.status !== "ready") {
    throw new Error(
      `Session ${id} must be authenticated to run kundeliste (status: ${session.status})`,
    );
  }

  session.status = "running";
  session.progress = { total: 1, completed: 0, failed: 0, currentModule: "kundeliste" };
  session.results = [];

  const { page } = session;

  const runDir = await startRunLogger();
  console.log(`\n[JOB] ========================================`);
  console.log(`[JOB] Starter kundeliste-job`);
  console.log(`[JOB] Log-mappe: ${runDir}`);
  console.log(`[JOB] ========================================\n`);

  const kundelisteResult = await runKundeliste(page);

  const taskResult: TaskResult = {
    customerCvr: "egen-virksomhed",
    moduleName: "Kundeliste",
    success: kundelisteResult.success,
    status: kundelisteResult.success ? "success" : "failed",
    itemsProcessed: kundelisteResult.clientCount,
    errors: kundelisteResult.errors,
  };
  session.results.push(taskResult);
  session.progress.completed = 1;
  if (!kundelisteResult.success) {
    session.progress.failed = 1;
  }

  session.progress.currentModule = undefined;
  session.status = "ready";
  console.log(`\n[JOB] ========================================`);
  console.log(`[JOB] Kundeliste-job afsluttet: ${kundelisteResult.clientCount} klienter`);
  console.log(`[JOB] Fejlede: ${session.progress.failed}`);
  console.log(`[JOB] ========================================\n`);

  await writeRunSummary({
    sessionId: id,
    startedAt: new Date().toISOString(),
    customers: ["egen-virksomhed"],
    modules: ["kundeliste"],
    total: 1,
    completed: 1,
    failed: session.progress.failed,
    results: session.results,
  });

  await stopRunLogger();
}

export interface RestoreTestResult {
  success: boolean;
  landedUrl: string;
  message: string;
}

export async function testRestoreSession(
  id: string,
): Promise<RestoreTestResult> {
  const statePath = getStatePath(id);

  try {
    await fs.access(statePath);
  } catch {
    return {
      success: false,
      landedUrl: "",
      message: `No saved state found for session ${id}`,
    };
  }

  let testContext: BrowserContext | undefined;
  try {
    console.log(`[RESTORE-TEST] Launching new context from saved state...`);
    testContext = await launchFromState(statePath);

    const page = testContext.pages()[0] ?? (await testContext.newPage());
    page.setDefaultTimeout(30_000);

    const forsideUrl = `https://skat.dk/ntse-front/forside`;
    console.log(`[RESTORE-TEST] Navigating to SKAT forside...`);
    await page.goto(forsideUrl, { waitUntil: "domcontentloaded" });

    await page.waitForTimeout(3_000);
    const landedUrl = page.url();

    const isOnForside = landedUrl.includes(FORSIDE_URL_FRAGMENT);
    const isOnProfileSelect = landedUrl.includes(SELECT_PROFILE_URL_FRAGMENT);
    const isOnLogin = landedUrl.includes("dcs-atn-gateway/login");

    let success = false;
    let message = "";

    if (isOnForside) {
      success = true;
      message = "Session restored successfully — landed on SKAT forside";
    } else if (isOnProfileSelect) {
      success = true;
      message =
        "Session restored — redirected to profile selector (still authenticated)";
    } else if (isOnLogin) {
      success = false;
      message =
        "Session restore failed — redirected to login (session not portable)";
    } else {
      success = false;
      message = `Session restore unclear — landed on unexpected URL: ${landedUrl}`;
    }

    console.log(`[RESTORE-TEST] ${message}`);
    return { success, landedUrl, message };
  } catch (err) {
    const msg = `Restore test error: ${err}`;
    console.error(`[RESTORE-TEST] ${msg}`);
    return { success: false, landedUrl: "", message: msg };
  } finally {
    if (testContext) {
      try {
        await testContext.close();
      } catch {
        // already closed
      }
    }
  }
}

async function acceptCookiesIfVisible(page: Page): Promise<void> {
  await page.waitForTimeout(1_500);
  const btn = page.getByRole("button", { name: "Acceptér" });
  try {
    await btn.waitFor({ state: "visible", timeout: 5_000 });
    await btn.click();
    await page.waitForTimeout(500);
  } catch {
    // No cookie banner or already accepted
  }
}

async function closeSession(session: SessionState): Promise<void> {
  try {
    await session.context.close();
  } catch {
    // Context may already be closed
  }
}

export function serializeSession(session: SessionState) {
  const base: Record<string, unknown> = {
    id: session.id,
    status: session.status,
    vncUrl: session.vncUrl,
  };

  if (session.customerCvr) {
    base.customerCvr = session.customerCvr;
  }

  if (session.currentUrl) {
    base.currentUrl = session.currentUrl;
  }

  if (session.progress) {
    base.progress = session.progress;
  }

  if (session.results) {
    base.results = session.results;
  }

  return base;
}
