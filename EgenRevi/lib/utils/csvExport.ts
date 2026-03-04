export function toCSV<T extends Record<string, unknown>>(data: T[]): string {
  if (!data.length) return ""

  const headers = Object.keys(data[0])
  const rows = data.map((row) =>
    headers
      .map((h) => {
        const val = String(row[h] ?? "")
        return val.includes(",") ? `"${val}"` : val
      })
      .join(","),
  )

  return [headers.join(","), ...rows].join("\n")
}

export function downloadCSV(
  filename: string,
  data: Record<string, unknown>[],
) {
  const csv = toCSV(data)
  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8",
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
