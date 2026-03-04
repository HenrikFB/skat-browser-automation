/** Generiske audit-events til kørsler og automatisering – ét sted, ingen duplikation. */

export type AuditEvent =
  | { kind: "job_started"; jobId: string; modules: string[]; customerCvrs: string[] }
  | { kind: "job_completed"; jobId: string; total: number; completed: number; failed: number }
  | { kind: "job_failed"; jobId: string; error: string }
  | { kind: "task_started"; jobId: string; taskId: string; module: string; cvr: string }
  | { kind: "task_completed"; jobId: string; taskId: string; module: string; cvr: string; itemsProcessed?: number }
  | { kind: "task_skipped"; jobId: string; taskId: string; module: string; cvr: string; reason: string }
  | { kind: "task_failed"; jobId: string; taskId: string; error: string }
  | { kind: "run"; message: string; context?: Record<string, unknown> }
