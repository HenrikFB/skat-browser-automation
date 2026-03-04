"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import type { ModulNavn, AppConfig, Kunde } from "@/lib/types"
import type { ModuleDefinition } from "@/lib/modules"
import { ArrowLeft, Play } from "lucide-react"

export default function OpretJobPage() {
  const router = useRouter()
  const [modules, setModules] = useState<ModuleDefinition[]>([])
  const [config, setConfig] = useState<AppConfig | null>(null)
  const [kunder, setKunder] = useState<Kunde[]>([])
  const [selectedModules, setSelectedModules] = useState<ModulNavn[]>([])
  const [selectedCvrs, setSelectedCvrs] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([
      fetch("/api/modules").then((r) => r.json()),
      fetch("/api/config").then((r) => r.json()),
      fetch("/api/kunder").then((r) => r.json()),
    ]).then(([m, c, k]) => {
      setModules(m)
      setConfig(c)
      setKunder(k)
    })
  }, [])

  function toggleModule(id: ModulNavn) {
    setSelectedModules((prev) =>
      prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id],
    )
  }

  function toggleKunde(cvr: string) {
    setSelectedCvrs((prev) =>
      prev.includes(cvr) ? prev.filter((c) => c !== cvr) : [...prev, cvr],
    )
  }

  function selectAllKunder() {
    if (selectedCvrs.length === kunder.length) {
      setSelectedCvrs([])
    } else {
      setSelectedCvrs(kunder.map((k) => k.cvr))
    }
  }

  async function handleSubmit() {
    if (!selectedModules.length || !selectedCvrs.length) return
    setSubmitting(true)
    setError(null)

    const res = await fetch("/api/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        modules: selectedModules,
        customerCvrs: selectedCvrs,
      }),
    })

    if (res.ok) {
      router.push("/jobs")
    } else {
      const data = await res.json()
      setError(data.error || "Fejl ved oprettelse")
      setSubmitting(false)
    }
  }

  const enabledModules = config
    ? modules.filter((m) => config.enabledModules.includes(m.id))
    : []

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => router.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Tilbage
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Opret job</h1>
          <p className="text-muted-foreground">Vælg moduler og kunder</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>1. Vælg moduler</CardTitle>
          <CardDescription>
            Hvilke data skal hentes? ({selectedModules.length} valgt)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {enabledModules.map((mod) => (
              <label
                key={mod.id}
                className="flex items-center gap-3 rounded-md border p-3 cursor-pointer hover:bg-accent transition-colors"
              >
                <Checkbox
                  checked={selectedModules.includes(mod.id)}
                  onCheckedChange={() => toggleModule(mod.id)}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{mod.displayName}</span>
                    {mod.status === "stub" && (
                      <Badge variant="secondary" className="text-xs">Stub</Badge>
                    )}
                  </div>
                </div>
              </label>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>2. Vælg kunder</CardTitle>
              <CardDescription>
                For hvilke kunder? ({selectedCvrs.length} af {kunder.length} valgt)
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={selectAllKunder}>
              {selectedCvrs.length === kunder.length ? "Fravælg alle" : "Vælg alle"}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {kunder.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4">
              Ingen kunder fundet. Synkroniser kunder fra kunder-siden.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {kunder.map((k) => (
                <label
                  key={k.id}
                  className="flex items-center gap-3 rounded-md border p-3 cursor-pointer hover:bg-accent transition-colors"
                >
                  <Checkbox
                    checked={selectedCvrs.includes(k.cvr)}
                    onCheckedChange={() => toggleKunde(k.cvr)}
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-medium">{k.navn}</div>
                    <div className="text-xs text-muted-foreground">CVR: {k.cvr}</div>
                  </div>
                </label>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Separator />

      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-sm font-medium">
                {selectedModules.length} modul(er) x {selectedCvrs.length} kunde(r) ={" "}
                <span className="font-bold">
                  {selectedModules.length * selectedCvrs.length} task(s)
                </span>
              </p>
              <p className="text-xs text-muted-foreground">
                Max {config?.maxConcurrentWorkers || "?"} parallelle browsere
              </p>
            </div>
            <Button
              onClick={handleSubmit}
              disabled={submitting || !selectedModules.length || !selectedCvrs.length}
              size="lg"
            >
              <Play className="mr-2 h-4 w-4" />
              {submitting ? "Opretter..." : "Start job"}
            </Button>
          </div>
          {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
        </CardContent>
      </Card>
    </div>
  )
}
