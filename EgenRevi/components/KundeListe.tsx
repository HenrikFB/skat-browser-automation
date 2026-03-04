"use client"

import { useEffect, useState } from "react"
import type { Kunde } from "@/lib/types"
import { cn } from "@/lib/utils"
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
import { RefreshCw } from "lucide-react"

export function KundeListe() {
  const [kunder, setKunder] = useState<Kunde[]>([])
  const [syncing, setSyncing] = useState(false)

  async function fetchKunder() {
    const res = await fetch("/api/kunder")
    const data = await res.json()
    setKunder(data)
  }

  async function syncKundeliste() {
    setSyncing(true)
    try {
      await fetch("/api/kunder/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          revisorCvr: "12345678",
          tastselvKode: "demo",
        }),
      })
      await fetchKunder()
    } finally {
      setSyncing(false)
    }
  }

  useEffect(() => {
    fetchKunder()
  }, [])

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Kundeliste</h2>
        <Button onClick={syncKundeliste} disabled={syncing} size="sm">
          <RefreshCw className={cn("mr-2 h-4 w-4", syncing && "animate-spin")} />
          {syncing ? "Synkroniserer..." : "Sync fra SKAT"}
        </Button>
      </div>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>CVR</TableHead>
              <TableHead>Navn</TableHead>
              <TableHead>Login</TableHead>
              <TableHead>Sidst synkroniseret</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {kunder.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground">
                  Ingen kunder endnu. Tryk &quot;Sync fra SKAT&quot; for at hente.
                </TableCell>
              </TableRow>
            ) : (
              kunder.map((k) => (
                <TableRow key={k.id}>
                  <TableCell className="font-mono">{k.cvr}</TableCell>
                  <TableCell>{k.navn}</TableCell>
                  <TableCell>{k.loginMetode}</TableCell>
                  <TableCell>
                    {new Date(k.synkroniseretDato).toLocaleDateString("da-DK")}
                  </TableCell>
                  <TableCell>
                    <Badge variant={k.aktiv ? "default" : "secondary"}>
                      {k.aktiv ? "Aktiv" : "Inaktiv"}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

