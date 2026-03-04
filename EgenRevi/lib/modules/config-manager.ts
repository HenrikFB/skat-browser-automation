import fs from "fs/promises"
import path from "path"
import type { ModulNavn } from "../types"
import { getModuleConfigSchema } from "./configs"
import { getModule } from "./registry"

const CONFIG_DIR = path.join(process.cwd(), "data", "module-configs")

export class ModuleConfigManager {
  async get(moduleId: ModulNavn): Promise<Record<string, unknown>> {
    const mod = getModule(moduleId)
    if (!mod) throw new Error(`Modul "${moduleId}" ikke fundet`)

    try {
      const filePath = path.join(CONFIG_DIR, `${moduleId}.json`)
      const raw = await fs.readFile(filePath, "utf-8")
      const parsed = JSON.parse(raw)
      const schema = getModuleConfigSchema(moduleId)
      const result = schema.safeParse(parsed)
      if (result.success) return result.data as Record<string, unknown>
    } catch {
      // File missing or invalid -- fall through to defaults
    }

    return { ...mod.defaultConfig }
  }

  async update(moduleId: ModulNavn, partial: Record<string, unknown>): Promise<Record<string, unknown>> {
    const current = await this.get(moduleId)
    const merged = { ...current, ...partial }
    const schema = getModuleConfigSchema(moduleId)
    const validated = schema.parse(merged)

    await fs.mkdir(CONFIG_DIR, { recursive: true })
    const filePath = path.join(CONFIG_DIR, `${moduleId}.json`)
    await fs.writeFile(filePath, JSON.stringify(validated, null, 2), "utf-8")

    return validated as Record<string, unknown>
  }
}

export const moduleConfigManager = new ModuleConfigManager()
