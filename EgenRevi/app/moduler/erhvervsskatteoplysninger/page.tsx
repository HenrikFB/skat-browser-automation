"use client"

import { useCallback, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Separator } from "@/components/ui/separator"
import { ModuleConfigForm } from "@/components/ModuleConfigForm"
import { JobStatus } from "@/components/JobStatus"
import type { ConfigFieldDescriptor } from "@/lib/modules/types"
import { Play, Save, FileText } from "lucide-react"

interface SkatteoplysningResult {
  cvr: string
  navn: string
  aar: number
  filSti?: string
  status: "hentet" | "fejlet" | "ingen_data"
}

export default function ErhvervsskatteoplysningerPage() {
  const [configFields, setConfigFields] = useState<ConfigFieldDescriptor[]>([])
  const [configValues, setConfigValues] = useState<Record<string, unknown>>({})
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [jobId, setJobId] = useState<string | null>(null)
  const [resultater, setResultater] = useState<SkatteoplysningResult[]>([])

  useEffect(() => {
    Promise.all([
      fetch("/api/modules").then((r) => r.json()),
      fetch("/api/modules/erhvervsskatteoplysninger/config").then((r) => r.json()),
    ]).then(([modules, config]) => {
      const mod = modules.find((m: { id: string }) => m.id === "erhvervsskatteoplysninger")
      if (mod) setConfigFields(mod.configFields ?? [])
      setConfigValues(config)
    })
  }, [])

  function handleConfigChange(key: string, value: unknown) {
    setConfigValues((prev) => ({ ...prev, [key]: value }))
  }

  async function saveConfig() {
    setSaving(true)
    try {
      const res = await fetch("/api/modules/erhvervsskatteoplysninger/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(configValues),
      })
      if (!res.ok) throw new Error("Gem fejlede")
    } finally {
      setSaving(false)
    }
  }

  const handleComplete = useCallback((jobResultater: unknown[]) => {
    const typed = jobResultater as { data: SkatteoplysningResult[] }[]
    const all = typed.flatMap((r) => r.data ?? [])
    setResultater(all)
    setLoading(false)
  }, [])

  async function startJob() {
    setLoading(true)
    setResultater([])

    await saveConfig()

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
      body: JSON.stringify({
        modules: ["erhvervsskatteoplysninger"],
        customerCvrs,
      }),
    })
    const job = await jobRes.json()
    setJobId(job.id)
  }

  const statusVariant: Record<string, "default" | "destructive" | "secondary"> = {
    hentet: "default",
    fejlet: "destructive",
    ingen_data: "secondary",
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Erhvervsskatteoplysninger
        </h1>
        <p className="text-muted-foreground">
          Hent virksomhedens skatteoplysninger fra SKAT for alle kunder
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Konfiguration</CardTitle>
          <CardDescription>
            Indstil indkomstår og eksportformat for denne kørsel
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ModuleConfigForm
            fields={configFields}
            values={configValues}
            onChange={handleConfigChange}
          />
          <Separator />
          <div className="flex items-center gap-3">
            <Button onClick={saveConfig} variant="outline" disabled={saving}>
              <Save className="mr-2 h-4 w-4" />
              {saving ? "Gemmer..." : "Gem indstillinger"}
            </Button>
            <Button onClick={startJob} disabled={loading}>
              <Play className="mr-2 h-4 w-4" />
              {loading ? "Kører..." : "Kør for alle kunder"}
            </Button>
            <JobStatus jobId={jobId} onComplete={handleComplete} />
          </div>
        </CardContent>
      </Card>

      {resultater.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Resultater</CardTitle>
            <CardDescription>
              {resultater.filter((r) => r.status === "hentet").length} af{" "}
              {resultater.length} skatteoplysninger hentet
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>CVR</TableHead>
                    <TableHead>Navn</TableHead>
                    <TableHead>Indkomstår</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Fil</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {resultater.map((r, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-mono">{r.cvr}</TableCell>
                      <TableCell>{r.navn}</TableCell>
                      <TableCell>{r.aar}</TableCell>
                      <TableCell>
                        <Badge variant={statusVariant[r.status] ?? "secondary"}>
                          {r.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {r.filSti && (
                          <span className="flex items-center gap-1 text-sm text-muted-foreground">
                            <FileText className="h-3 w-3" />
                            {r.filSti.split("/").pop()}
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
