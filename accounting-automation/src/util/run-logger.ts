import fs from "node:fs/promises";
import path from "node:path";

const RUNS_DIR = path.resolve("data", "runs");

let currentRunDir: string | null = null;
let logStream: fs.FileHandle | null = null;
let originalConsoleLog: typeof console.log;
let originalConsoleError: typeof console.error;
let originalConsoleWarn: typeof console.warn;

function timestamp(): string {
  return new Date().toISOString();
}

function formatRunDirName(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return [
    now.getFullYear(),
    pad(now.getMonth() + 1),
    pad(now.getDate()),
    "_",
    pad(now.getHours()),
    pad(now.getMinutes()),
    pad(now.getSeconds()),
  ].join("");
}

export async function startRunLogger(): Promise<string> {
  const dirName = formatRunDirName();
  currentRunDir = path.join(RUNS_DIR, dirName);
  await fs.mkdir(currentRunDir, { recursive: true });

  const logPath = path.join(currentRunDir, "run.log");
  logStream = await fs.open(logPath, "a");

  originalConsoleLog = console.log;
  originalConsoleError = console.error;
  originalConsoleWarn = console.warn;

  const writeToLog = async (level: string, args: unknown[]) => {
    if (!logStream) return;
    const message = args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" ");
    const line = `${timestamp()} [${level}] ${message}\n`;
    await logStream.write(line);
  };

  console.log = (...args: unknown[]) => {
    originalConsoleLog(...args);
    writeToLog("INFO", args);
  };

  console.error = (...args: unknown[]) => {
    originalConsoleError(...args);
    writeToLog("ERROR", args);
  };

  console.warn = (...args: unknown[]) => {
    originalConsoleWarn(...args);
    writeToLog("WARN", args);
  };

  console.log(`[RUN-LOG] Kørsel logges til: ${currentRunDir}`);
  return currentRunDir;
}

export async function stopRunLogger(): Promise<void> {
  if (logStream) {
    await logStream.close();
    logStream = null;
  }
  if (originalConsoleLog) {
    console.log = originalConsoleLog;
    console.error = originalConsoleError;
    console.warn = originalConsoleWarn;
  }
  currentRunDir = null;
}

export function getRunDir(): string | null {
  return currentRunDir;
}

export async function writeRunSummary(summary: Record<string, unknown>): Promise<void> {
  if (!currentRunDir) return;
  const summaryPath = path.join(currentRunDir, "summary.json");
  await fs.writeFile(summaryPath, JSON.stringify(summary, null, 2));
}
