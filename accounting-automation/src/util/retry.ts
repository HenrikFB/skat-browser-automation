import type { Page } from "playwright";

export interface RetryOptions {
  maxRetries: number;
  baseDelayMs: number;
  backoffMultiplier: number;
  /** Optional: label for log messages */
  label?: string;
  /** Optional: page reference for recovery (navigate back from error pages) */
  page?: Page;
  /** Optional: URL to navigate back to before retrying */
  recoveryUrl?: string;
}

const DEFAULT_OPTIONS: RetryOptions = {
  maxRetries: 3,
  baseDelayMs: 2_000,
  backoffMultiplier: 2,
};

const RETRYABLE_PATTERNS = [
  "HTTPCode500",
  "TimeoutError",
  "net::ERR_",
  "NS_ERROR_",
  "ECONNREFUSED",
  "ECONNRESET",
  "ETIMEDOUT",
  "ERR_CONNECTION",
  "Target closed",
  "Navigation failed",
  "frame was detached",
];

const NON_RETRYABLE_PATTERNS = [
  "dcs-atn-gateway/login",
  "Session expired",
  "session not found",
];

export function isRetryableError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);

  for (const pattern of NON_RETRYABLE_PATTERNS) {
    if (msg.includes(pattern)) return false;
  }

  for (const pattern of RETRYABLE_PATTERNS) {
    if (msg.includes(pattern)) return true;
  }

  return false;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function attemptRecovery(
  page: Page | undefined,
  recoveryUrl: string | undefined,
  label: string,
): Promise<void> {
  if (!page || !recoveryUrl) return;

  try {
    const currentUrl = page.url();
    if (currentUrl.includes("HTTPCode500") || currentUrl.includes("HTTPCode")) {
      console.log(`[RETRY] ${label} – page on error page, navigating back to recovery URL...`);
      await page.goto(recoveryUrl, { waitUntil: "domcontentloaded", timeout: 30_000 });
    }
  } catch {
    console.warn(`[RETRY] ${label} – recovery navigation failed, continuing anyway`);
  }
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  opts?: Partial<RetryOptions>,
): Promise<T> {
  const options: RetryOptions = { ...DEFAULT_OPTIONS, ...opts };
  const { maxRetries, baseDelayMs, backoffMultiplier, label, page, recoveryUrl } = options;
  const tag = label ?? "operation";

  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;

      if (attempt === maxRetries || !isRetryableError(error)) {
        throw error;
      }

      const waitMs = baseDelayMs * Math.pow(backoffMultiplier, attempt);
      const errMsg = error instanceof Error ? error.message.split("\n")[0] : String(error);
      console.log(
        `[RETRY] ${tag} – attempt ${attempt + 1}/${maxRetries + 1} failed: ${errMsg}. Retrying in ${waitMs}ms...`,
      );

      await delay(waitMs);
      await attemptRecovery(page, recoveryUrl, tag);
    }
  }

  throw lastError;
}
