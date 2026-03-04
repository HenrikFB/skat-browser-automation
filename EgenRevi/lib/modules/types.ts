import type { ModulNavn } from "../types"

export type ModuleStatus = "implemented" | "stub"

export type ModuleCategory =
  | "moms"
  | "skat"
  | "indkomst"
  | "registrering"
  | "andet"

export type ConfigFieldType = "number" | "select" | "multi-select" | "boolean" | "text"

export interface ConfigFieldOption {
  value: string
  label: string
}

export interface ConfigFieldDescriptor {
  key: string
  label: string
  type: ConfigFieldType
  description?: string
  options?: ConfigFieldOption[]
  min?: number
  max?: number
  defaultValue: unknown
}

export interface ModuleDefinition {
  id: ModulNavn
  displayName: string
  description: string
  category: ModuleCategory
  status: ModuleStatus
  defaultConfig: Record<string, unknown>
  configFields: ConfigFieldDescriptor[]
}
