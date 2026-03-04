"use client"

import { useEffect, useState } from "react"
import type { Job } from "@/lib/types"
import { Badge } from "@/components/ui/badge"

const statusVariant: Record<
  Job["status"],
  "default" | "secondary" | "destructive" | "outline"
> = {
  pending: "outline",
  awaiting_login: "secondary",
  running: "secondary",
  completed: "default",
  failed: "destructive",
}

const statusLabel: Record<Job["status"], string> = {
  pending: "Venter",
  awaiting_login: "Godkend MitID...",
  running: "Kører...",
  completed: "Færdig",
  failed: "Fejlet",
}

interface JobStatusProps {
  jobId: string | null
  onComplete?: (resultater: unknown[]) => void
}

export function JobStatus({ jobId, onComplete }: JobStatusProps) {
  const [job, setJob] = useState<Job | null>(null)

  useEffect(() => {
    if (!jobId) return

    const interval = setInterval(async () => {
      const res = await fetch(`/api/jobs/${jobId}`)
      const data = await res.json()
      setJob(data.job)

      if (data.job.status === "completed" || data.job.status === "failed") {
        clearInterval(interval)
        if (data.job.status === "completed" && onComplete) {
          onComplete(data.resultater)
        }
      }
    }, 1000)

    return () => clearInterval(interval)
  }, [jobId, onComplete])

  if (!jobId || !job) return null

  const isAwaitingLogin = job.status === "awaiting_login"

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <Badge variant={statusVariant[job.status]} className={isAwaitingLogin ? "animate-pulse" : ""}>
          {statusLabel[job.status]}
        </Badge>
        {job.progress && (
          <span className="text-sm text-muted-foreground">
            {job.progress.completed + job.progress.failed}/{job.progress.total}
          </span>
        )}
        {job.fejlBesked && (
          <span className="text-sm text-destructive">{job.fejlBesked}</span>
        )}
      </div>
      {isAwaitingLogin && (
        <p className="text-sm text-muted-foreground">
          En browser er åbnet – godkend MitID for at fortsætte kørslen.
        </p>
      )}
    </div>
  )
}
