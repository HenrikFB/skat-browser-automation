import type { z } from "zod"
import type { ModulNavn } from "../../types"
import { baseModuleConfigSchema } from "./_base"
import { erhvervsskatteoplysningerConfigSchema } from "./erhvervsskatteoplysninger"
import { momskvitteringerConfigSchema } from "./momskvitteringer"

const schemas: Partial<Record<ModulNavn, z.ZodType>> = {
  erhvervsskatteoplysninger: erhvervsskatteoplysningerConfigSchema,
  momskvitteringer: momskvitteringerConfigSchema,
}

export function getModuleConfigSchema(moduleId: ModulNavn): z.ZodType {
  return schemas[moduleId] ?? baseModuleConfigSchema
}

export { baseModuleConfigSchema } from "./_base"
export {
  erhvervsskatteoplysningerConfigSchema,
  erhvervsskatteoplysningerDefaultConfig,
  erhvervsskatteoplysningerConfigFields,
} from "./erhvervsskatteoplysninger"
export {
  momskvitteringerConfigSchema,
  momskvitteringerDefaultConfig,
  momskvitteringerConfigFields,
} from "./momskvitteringer"
