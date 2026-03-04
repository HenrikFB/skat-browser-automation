"use client"

import { useCallback, useState } from "react"
import type { UdloebsdatoRaekke, JobResultat } from "@/lib/types"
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

export default function UdloebsdatoPage() {
  const [resultater, setResultater] = useState<UdloebsdatoRaekke[]>([])
  const [loading, setLoading] = useState(false)
  const [jobId, setJobId] = useState<string | null>(null)

  const handleComplete = useCallback(
    (jobResultater: unknown[]) => {
      const typedResultater = jobResultater as JobResultat<
        UdloebsdatoRaekke[]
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
      body: JSON.stringify({ modules: ["udloebsdato_cvr"], customerCvrs }),
    })
    const job = await jobRes.json()
    setJobId(job.id)
  }

  function urgencyVariant(dage: number) {
    if (dage <= 30) return "destructive" as const
    if (dage <= 90) return "secondary" as const
    return "default" as const
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Udløbsdato</h1>
        <p className="text-muted-foreground">
          Oversigt over udløbsdatoer for TastSelv-koder
        </p>
      </div>

      <div className="flex items-center gap-3">
        <Button onClick={startJob} disabled={loading}>
          <Play className="mr-2 h-4 w-4" />
          {loading ? "Henter..." : "Kør udløbsdato-tjek"}
        </Button>
        <CSVExport
          filename="udloebsdato.csv"
          data={resultater as unknown as Record<string, unknown>[]}
        />
        <JobStatus jobId={jobId} onComplete={handleComplete} />
      </div>

      {resultater.length > 0 && (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>CVR/CPR</TableHead>
                <TableHead>Navn</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Udløbsdato</TableHead>
                <TableHead>Dage tilbage</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {resultater.map((r, i) => (
                <TableRow key={i}>
                  <TableCell className="font-mono">
                    {r.cvr || r.cpr}
                  </TableCell>
                  <TableCell>{r.navn}</TableCell>
                  <TableCell>{r.type}</TableCell>
                  <TableCell>{r.udloebsDato}</TableCell>
                  <TableCell>
                    <Badge variant={urgencyVariant(r.dagetilbage)}>
                      {r.dagetilbage} dage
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
