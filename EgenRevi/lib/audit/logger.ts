import fs from "fs/promises"
import path from "path"
import type { AuditEvent } from "./types"

const AUDIT_DIR = path.join(process.cwd(), "data", "logs")
const AUDIT_FILE = "audit.log"

function formatEvent(event: AuditEvent): string {
  const ts = new Date().toISOString()
  switch (event.kind) {
    case "job_started":
      return `[${ts}] JOB_STARTED jobId=${event.jobId} modules=[${event.modules.join(",")}] cvrs=[${event.customerCvrs.join(",")}]`
    case "job_completed":
      return `[${ts}] JOB_COMPLETED jobId=${event.jobId} completed=${event.completed}/${event.total} failed=${event.failed}`
    case "job_failed":
      return `[${ts}] JOB_FAILED jobId=${event.jobId} error=${event.error}`
    case "task_started":
      return `[${ts}] TASK_STARTED jobId=${event.jobId} taskId=${event.taskId} module=${event.module} cvr=${event.cvr}`
    case "task_completed":
      return `[${ts}] TASK_COMPLETED jobId=${event.jobId} taskId=${event.taskId} module=${event.module} cvr=${event.cvr} items=${event.itemsProcessed ?? "?"}`
    case "task_skipped":
      return `[${ts}] TASK_SKIPPED jobId=${event.jobId} taskId=${event.taskId} module=${event.module} cvr=${event.cvr} reason=${event.reason}`
    case "task_failed":
      return `[${ts}] TASK_FAILED jobId=${event.jobId} taskId=${event.taskId} error=${event.error}`
    case "run":
      return `[${ts}] RUN ${event.message}${event.context ? " " + JSON.stringify(event.context) : ""}`
    default:
      return `[${ts}] AUDIT ${JSON.stringify(event)}`
  }
}

async function appendToFile(line: string): Promise<void> {
  try {
    await fs.mkdir(AUDIT_DIR, { recursive: true })
    const filePath = path.join(AUDIT_DIR, AUDIT_FILE)
    await fs.appendFile(filePath, line + "\n", "utf-8")
  } catch (e) {
    console.warn("[AUDIT] Kunne ikke skrive til logfil:", e)
  }
}

/** Generisk audit-log – kald ved hver kørsel/automatisering uden at duplikere kode. */
export function log(event: AuditEvent): void {
  const line = formatEvent(event)
  console.log(line)
  appendToFile(line).catch(() => {})
}

export const audit = {
  log,

  jobStarted(jobId: string, modules: string[], customerCvrs: string[]): void {
    log({ kind: "job_started", jobId, modules, customerCvrs })
  },

  jobCompleted(jobId: string, total: number, completed: number, failed: number): void {
    log({ kind: "job_completed", jobId, total, completed, failed })
  },

  jobFailed(jobId: string, error: string): void {
    log({ kind: "job_failed", jobId, error })
  },

  taskStarted(jobId: string, taskId: string, module: string, cvr: string): void {
    log({ kind: "task_started", jobId, taskId, module, cvr })
  },

  taskCompleted(
    jobId: string,
    taskId: string,
    module: string,
    cvr: string,
    itemsProcessed?: number,
  ): void {
    log({ kind: "task_completed", jobId, taskId, module, cvr, itemsProcessed })
  },

  taskSkipped(jobId: string, taskId: string, module: string, cvr: string, reason: string): void {
    log({ kind: "task_skipped", jobId, taskId, module, cvr, reason })
  },

  taskFailed(jobId: string, taskId: string, error: string): void {
    log({ kind: "task_failed", jobId, taskId, error })
  },

  /** Generisk kørsel (scripts, one-off automatisering). */
  run(message: string, context?: Record<string, unknown>): void {
    log({ kind: "run", message, context })
  },
}
