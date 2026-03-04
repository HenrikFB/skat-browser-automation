import fs from "fs/promises"
import path from "path"
import type { AppConfig } from "../types"
import { appConfigSchema } from "./schema"
import { DEFAULT_CONFIG } from "./defaults"

const CONFIG_PATH = path.join(process.cwd(), "data", "config.json")

export class ConfigManager {
  private cache: AppConfig | null = null

  async get(): Promise<AppConfig> {
    if (this.cache) return this.cache

    try {
      const raw = await fs.readFile(CONFIG_PATH, "utf-8")
      const parsed = JSON.parse(raw)
      const result = appConfigSchema.safeParse(parsed)
      if (result.success) {
        this.cache = result.data
        return result.data
      }
      console.warn("[CONFIG] Ugyldig config på disk, bruger defaults:", result.error.issues)
      return DEFAULT_CONFIG
    } catch {
      return DEFAULT_CONFIG
    }
  }

  async update(partial: Partial<AppConfig>): Promise<AppConfig> {
    const current = await this.get()
    const merged = { ...current, ...partial }
    const result = appConfigSchema.parse(merged)
    await fs.mkdir(path.dirname(CONFIG_PATH), { recursive: true })
    await fs.writeFile(CONFIG_PATH, JSON.stringify(result, null, 2), "utf-8")
    this.cache = result
    return result
  }

  async reset(): Promise<AppConfig> {
    await fs.mkdir(path.dirname(CONFIG_PATH), { recursive: true })
    await fs.writeFile(CONFIG_PATH, JSON.stringify(DEFAULT_CONFIG, null, 2), "utf-8")
    this.cache = DEFAULT_CONFIG
    return DEFAULT_CONFIG
  }

  clearCache(): void {
    this.cache = null
  }
}

export const configManager = new ConfigManager()
