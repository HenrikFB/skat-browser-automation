import type { AppConfig } from "../types"
import { ALL_MODUL_NAVNE } from "../types"

export const DEFAULT_CONFIG: AppConfig = {
  maxConcurrentWorkers: 2,
  headless: true,
  loginMetode: "mitid",
  defaultMaxIterations: 50,
  timeoutMs: 120_000,
  enabledModules: [...ALL_MODUL_NAVNE],
}
