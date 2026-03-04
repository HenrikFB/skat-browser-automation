import { z } from "zod"
import { baseModuleConfigSchema } from "./_base"
import type { ConfigFieldDescriptor } from "../types"

export const momskvitteringerConfigSchema = baseModuleConfigSchema.extend({
  maxIterations: z.number().int().min(1).max(100),
})

export type MomskvitteringerConfig = z.infer<typeof momskvitteringerConfigSchema>

export const momskvitteringerDefaultConfig: Record<string, unknown> = {
  maxIterations: 3,
}

export const momskvitteringerConfigFields: ConfigFieldDescriptor[] = [
  {
    key: "maxIterations",
    label: "Maks kvitteringer",
    type: "number",
    description: "Antal kvitteringer der hentes per kunde",
    min: 1,
    max: 100,
    defaultValue: 3,
  },
]
