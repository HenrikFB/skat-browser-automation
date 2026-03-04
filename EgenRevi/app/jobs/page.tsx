"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { Job } from "@/lib/types"
import { Plus, RefreshCw } from "lucide-react"

const statusVariant: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  completed: "default",
  running: "secondary",
  awaiting_login: "secondary",
  pending: "outline",
  failed: "destructive",
}

const statusLabel: Record<string, string> = {
  completed: "Fuldført",
  running: "Kører",
  awaiting_login: "Godkend MitID",
  pending: "Venter",
  failed: "Fejlet",
}

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)

  async function loadJobs() {
    setLoading(true)
    const res = await fetch("/api/jobs")
    const data = await res.json()
    setJobs(data.reverse())
    setLoading(false)
  }

  useEffect(() => {
    loadJobs()
    const interval = setInterval(loadJobs, 5000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Jobs</h1>
          <p className="text-muted-foreground">Oversigt over alle kørseler</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={loadJobs} disabled={loading}>
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Opdater
          </Button>
          <Link href="/jobs/opret">
            <Button size="sm">
              <Plus className="mr-2 h-4 w-4" />
              Opret job
            </Button>
          </Link>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Status</TableHead>
                <TableHead>Moduler</TableHead>
                <TableHead>Kunder</TableHead>
                <TableHead>Progress</TableHead>
                <TableHead>Oprettet</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobs.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                    Ingen jobs endnu
                  </TableCell>
                </TableRow>
              )}
              {jobs.map((job) => (
                <TableRow key={job.id}>
                  <TableCell>
                    <Badge variant={statusVariant[job.status] || "secondary"}>
                      {statusLabel[job.status] || job.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {job.modules.map((m) => (
                        <Badge key={m} variant="outline" className="text-xs">
                          {m}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">
                    {job.customerCvrs.length} kunde(r)
                  </TableCell>
                  <TableCell className="text-sm">
                    {job.progress
                      ? `${job.progress.completed + job.progress.failed}/${job.progress.total}`
                      : "-"}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(job.oprettetDato).toLocaleString("da-DK")}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
