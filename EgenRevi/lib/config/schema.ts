import { z } from "zod"
import { ALL_MODUL_NAVNE } from "../types"
import type { ModulNavn } from "../types"

const modulNavnEnum = z.enum(
  ALL_MODUL_NAVNE as [ModulNavn, ...ModulNavn[]],
)

export const appConfigSchema = z.object({
  maxConcurrentWorkers: z
    .number()
    .int()
    .min(1, "Mindst 1 worker")
    .max(10, "Højst 10 workers"),
  headless: z.boolean(),
  loginMetode: z.enum(["tastselv", "mitid"]),
  defaultMaxIterations: z
    .number()
    .int()
    .min(1, "Mindst 1 iteration")
    .max(1000, "Højst 1000 iterationer"),
  timeoutMs: z
    .number()
    .int()
    .min(5000, "Mindst 5 sekunder")
    .max(600_000, "Højst 10 minutter"),
  enabledModules: z
    .array(modulNavnEnum)
    .min(1, "Mindst ét modul skal være aktiveret"),
})

export type AppConfigInput = z.input<typeof appConfigSchema>
