"use client"

import { useCallback, useState } from "react"
import type { MomsindberetningRaekke, JobResultat } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { JobStatus } from "@/components/JobStatus"
import { CSVExport } from "@/components/CSVExport"
import { Play } from "lucide-react"

export default function MomsindberetningPage() {
  const [resultater, setResultater] = useState<MomsindberetningRaekke[]>([])
  const [loading, setLoading] = useState(false)
  const [jobId, setJobId] = useState<string | null>(null)

  const handleComplete = useCallback(
    (jobResultater: unknown[]) => {
      const typedResultater = jobResultater as JobResultat<
        MomsindberetningRaekke[]
      >[]
      const alleRaekker = typedResultater.flatMap((r) => r.data)
      setResultater(alleRaekker)
      setLoading(false)
    },
    [],
  )

  async function startJob() {
    setLoading(true)
    setResultater([])

    const kunderRes = await fetch("/api/kunder")
    const kunder = await kunderRes.json()
    const customerCvrs = kunder.map((k: { cvr: string }) => k.cvr)

    if (!customerCvrs.length) {
      setLoading(false)
      return
    }

    const jobRes = await fetch("/api/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ modules: ["momsindberetning"], customerCvrs }),
    })
    const job = await jobRes.json()
    setJobId(job.id)
  }

  const statusVariant = {
    indberettet: "default" as const,
    mangler: "destructive" as const,
    overskredet: "destructive" as const,
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Momsindberetning
        </h1>
        <p className="text-muted-foreground">
          Status for momsindberetninger på tværs af alle kunder
        </p>
      </div>

      <div className="flex items-center gap-3">
        <Button onClick={startJob} disabled={loading}>
          <Play className="mr-2 h-4 w-4" />
          {loading ? "Henter..." : "Kør momsindberetning"}
        </Button>
        <CSVExport
          filename="momsindberetning.csv"
          data={resultater as unknown as Record<string, unknown>[]}
        />
        <JobStatus jobId={jobId} onComplete={handleComplete} />
      </div>

      {resultater.length > 0 && (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>CVR</TableHead>
                <TableHead>Navn</TableHead>
                <TableHead>Periode</TableHead>
                <TableHead>Frist</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {resultater.map((r, i) => (
                <TableRow key={i}>
                  <TableCell className="font-mono">{r.cvr}</TableCell>
                  <TableCell>{r.navn}</TableCell>
                  <TableCell>{r.periode}</TableCell>
                  <TableCell>{r.frist}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant[r.status]}>
                      {r.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
