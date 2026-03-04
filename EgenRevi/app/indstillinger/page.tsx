"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Checkbox } from "@/components/ui/checkbox"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import type { AppConfig, ModulNavn } from "@/lib/types"
import type { ModuleDefinition } from "@/lib/modules"

export default function IndstillingerPage() {
  const [config, setConfig] = useState<AppConfig | null>(null)
  const [modules, setModules] = useState<ModuleDefinition[]>([])
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([
      fetch("/api/config").then((r) => r.json()),
      fetch("/api/modules").then((r) => r.json()),
    ]).then(([c, m]) => {
      setConfig(c)
      setModules(m)
    })
  }, [])

  async function handleSave() {
    if (!config) return
    setSaving(true)
    setError(null)
    setSaved(false)

    const res = await fetch("/api/config", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(config),
    })

    if (res.ok) {
      const updated = await res.json()
      setConfig(updated)
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } else {
      const data = await res.json()
      setError(data.error || "Fejl ved gemning")
    }
    setSaving(false)
  }

  function toggleModule(id: ModulNavn) {
    if (!config) return
    const enabled = config.enabledModules.includes(id)
    setConfig({
      ...config,
      enabledModules: enabled
        ? config.enabledModules.filter((m) => m !== id)
        : [...config.enabledModules, id],
    })
  }

  if (!config) {
    return <div className="p-6">Indlæser konfiguration...</div>
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Indstillinger</h1>
        <p className="text-muted-foreground">
          Konfiguration af automatiseringsplatformen
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Generelle indstillinger</CardTitle>
          <CardDescription>Browser-automation og login-konfiguration</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="workers">Antal parallelle browsere</Label>
              <Input
                id="workers"
                type="number"
                min={1}
                max={10}
                value={config.maxConcurrentWorkers}
                onChange={(e) =>
                  setConfig({ ...config, maxConcurrentWorkers: parseInt(e.target.value) || 1 })
                }
              />
              <p className="text-xs text-muted-foreground">
                Hvor mange browsere der kører samtidigt (1-10)
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="iterations">Default max iterationer</Label>
              <Input
                id="iterations"
                type="number"
                min={1}
                max={1000}
                value={config.defaultMaxIterations}
                onChange={(e) =>
                  setConfig({ ...config, defaultMaxIterations: parseInt(e.target.value) || 1 })
                }
              />
              <p className="text-xs text-muted-foreground">
                Max antal elementer per modul (fx kvitteringer)
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="timeout">Timeout (sekunder)</Label>
              <Input
                id="timeout"
                type="number"
                min={5}
                max={600}
                value={Math.round(config.timeoutMs / 1000)}
                onChange={(e) =>
                  setConfig({ ...config, timeoutMs: (parseInt(e.target.value) || 5) * 1000 })
                }
              />
              <p className="text-xs text-muted-foreground">
                Maks ventetid for MitID-login og sideindlæsning
              </p>
            </div>

            <div className="space-y-2">
              <Label>Login-metode</Label>
              <div className="flex gap-4 pt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="login"
                    checked={config.loginMetode === "mitid"}
                    onChange={() => setConfig({ ...config, loginMetode: "mitid" })}
                    className="accent-primary"
                  />
                  <span className="text-sm">MitID</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="login"
                    checked={config.loginMetode === "tastselv"}
                    onChange={() => setConfig({ ...config, loginMetode: "tastselv" })}
                    className="accent-primary"
                  />
                  <span className="text-sm">TastSelv-kode</span>
                </label>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-md border p-4">
            <div className="space-y-0.5">
              <Label htmlFor="headless">Headless mode</Label>
              <p className="text-xs text-muted-foreground">
                Kør browsere uden synlig GUI (kræves til PDF-generering)
              </p>
            </div>
            <Switch
              id="headless"
              checked={config.headless}
              onCheckedChange={(checked) => setConfig({ ...config, headless: checked })}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Aktiverede moduler</CardTitle>
          <CardDescription>
            Vælg hvilke SKAT-moduler der er tilgængelige for jobs
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2">
            {modules.map((mod) => (
              <label
                key={mod.id}
                className="flex items-center gap-3 rounded-md border p-3 cursor-pointer hover:bg-accent transition-colors"
              >
                <Checkbox
                  checked={config.enabledModules.includes(mod.id)}
                  onCheckedChange={() => toggleModule(mod.id)}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{mod.displayName}</span>
                    <Badge variant={mod.status === "implemented" ? "default" : "secondary"} className="text-xs">
                      {mod.status === "implemented" ? "Klar" : "Stub"}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">{mod.description}</p>
                </div>
              </label>
            ))}
          </div>
        </CardContent>
      </Card>

      <Separator />

      <div className="flex items-center gap-4">
        <Button onClick={handleSave} disabled={saving}>
          {saving ? "Gemmer..." : "Gem indstillinger"}
        </Button>
        {saved && <span className="text-sm text-green-600">Gemt!</span>}
        {error && <span className="text-sm text-destructive">{error}</span>}
      </div>
    </div>
  )
}
