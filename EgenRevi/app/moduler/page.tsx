"use client"

import { useEffect, useState } from "react"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import type { ModuleDefinition } from "@/lib/modules"
import {
  FileText,
  Receipt,
  Building2,
  ClipboardList,
  Clock,
  Landmark,
  Users,
  Banknote,
} from "lucide-react"

const categoryIcons: Record<string, React.ElementType> = {
  moms: Receipt,
  skat: Landmark,
  indkomst: Banknote,
  registrering: ClipboardList,
  andet: FileText,
}

const categoryLabels: Record<string, string> = {
  moms: "Moms & afgift",
  skat: "Skat & selvangivelse",
  indkomst: "Indkomst & udbytte",
  registrering: "Registrering & frister",
  andet: "Andet",
}

export default function ModulerPage() {
  const [modules, setModules] = useState<ModuleDefinition[]>([])

  useEffect(() => {
    fetch("/api/modules")
      .then((r) => r.json())
      .then(setModules)
  }, [])

  const categories = [...new Set(modules.map((m) => m.category))]

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Moduler</h1>
        <p className="text-muted-foreground">
          Alle tilgængelige SKAT-moduler ({modules.filter((m) => m.status === "implemented").length} implementeret,{" "}
          {modules.filter((m) => m.status === "stub").length} planlagt)
        </p>
      </div>

      {categories.map((cat) => {
        const Icon = categoryIcons[cat] || FileText
        const catModules = modules.filter((m) => m.category === cat)

        return (
          <div key={cat} className="space-y-3">
            <div className="flex items-center gap-2">
              <Icon className="h-5 w-5 text-muted-foreground" />
              <h2 className="text-lg font-semibold">{categoryLabels[cat] || cat}</h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {catModules.map((mod) => (
                <Card
                  key={mod.id}
                  className={mod.status === "stub" ? "opacity-60" : ""}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">{mod.displayName}</CardTitle>
                      <Badge
                        variant={mod.status === "implemented" ? "default" : "secondary"}
                      >
                        {mod.status === "implemented" ? "Klar" : "Kommer snart"}
                      </Badge>
                    </div>
                    <CardDescription>{mod.description}</CardDescription>
                  </CardHeader>
                </Card>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
