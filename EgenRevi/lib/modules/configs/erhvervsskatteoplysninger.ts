import { z } from "zod"
import { baseModuleConfigSchema } from "./_base"
import type { ConfigFieldDescriptor } from "../types"

/** SKAT tilbyder kun indkomstår 2019–2025. */
const MIN_INCOME_YEAR = 2019
const MAX_INCOME_YEAR = 2025
const yearOptions = Array.from(
  { length: MAX_INCOME_YEAR - MIN_INCOME_YEAR + 1 },
  (_, i) => MAX_INCOME_YEAR - i,
)

export const erhvervsskatteoplysningerConfigSchema = baseModuleConfigSchema.extend({
  indkomstaar: z.array(z.number().int().min(MIN_INCOME_YEAR).max(MAX_INCOME_YEAR)).min(1),
  exportFormat: z.enum(["pdf", "screenshot"]),
})

export type ErhvervsskatteoplysningerConfig = z.infer<typeof erhvervsskatteoplysningerConfigSchema>

export const erhvervsskatteoplysningerDefaultConfig: Record<string, unknown> = {
  maxIterations: 50,
  indkomstaar: [MAX_INCOME_YEAR],
  exportFormat: "pdf",
}

export const erhvervsskatteoplysningerConfigFields: ConfigFieldDescriptor[] = [
  {
    key: "indkomstaar",
    label: "Indkomstår",
    type: "multi-select",
    description: "Vælg et eller flere indkomstår at hente skatteoplysninger for (2019–2025)",
    options: yearOptions.map((y) => ({ value: String(y), label: String(y) })),
    defaultValue: [MAX_INCOME_YEAR],
  },
  {
    key: "exportFormat",
    label: "Eksportformat",
    type: "select",
    description: "Hvordan skal skatteoplysningerne gemmes",
    options: [
      { value: "pdf", label: "PDF (print fra browser)" },
      { value: "screenshot", label: "Screenshot" },
    ],
    defaultValue: "pdf",
  },
]
