"use client"

import { Button } from "@/components/ui/button"
import { Download } from "lucide-react"
import { downloadCSV } from "@/lib/utils/csvExport"

interface CSVExportProps {
  filename: string
  data: Record<string, unknown>[]
  label?: string
}

export function CSVExport({
  filename,
  data,
  label = "Eksporter CSV",
}: CSVExportProps) {
  if (!data.length) return null

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() => downloadCSV(filename, data)}
    >
      <Download className="mr-2 h-4 w-4" />
      {label}
    </Button>
  )
}
