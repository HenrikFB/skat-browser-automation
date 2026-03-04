import { chromium, type BrowserContext } from "playwright";
import path from "node:path";
import fs from "node:fs/promises";

const SYSTEM_CHROMIUM = process.env.CHROMIUM_PATH || "/usr/bin/chromium";
const USER_DATA_BASE = "/tmp/chromium-profiles";

const SHARED_LAUNCH_ARGS = [
  "--no-sandbox",
  "--disable-setuid-sandbox",
  "--start-maximized",
  "--app=about:blank",
  "--window-size=1920,1080",
];

function useSystemChromium(): boolean {
  return process.env.PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD === "1";
}

export async function launchAppContext(): Promise<BrowserContext> {
  const userDataDir = path.join(USER_DATA_BASE, `session-${Date.now()}`);
  await fs.mkdir(userDataDir, { recursive: true });

  return chromium.launchPersistentContext(userDataDir, {
    headless: false,
    ...(useSystemChromium() && { executablePath: SYSTEM_CHROMIUM }),
    viewport: { width: 1920, height: 1080 },
    locale: "da-DK",
    args: SHARED_LAUNCH_ARGS,
  });
}

export async function launchFromState(
  statePath: string,
): Promise<BrowserContext> {
  const state = JSON.parse(await fs.readFile(statePath, "utf-8"));
  const userDataDir = path.join(USER_DATA_BASE, `restored-${Date.now()}`);
  await fs.mkdir(userDataDir, { recursive: true });

  return chromium.launchPersistentContext(userDataDir, {
    headless: false,
    ...(useSystemChromium() && { executablePath: SYSTEM_CHROMIUM }),
    viewport: { width: 1920, height: 1080 },
    locale: "da-DK",
    args: SHARED_LAUNCH_ARGS,
    storageState: state,
  });
}
