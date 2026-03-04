import { z } from "zod"

export const baseModuleConfigSchema = z.object({
  maxIterations: z.number().int().min(1).max(1000),
})

export type BaseModuleConfig = z.infer<typeof baseModuleConfigSchema>
