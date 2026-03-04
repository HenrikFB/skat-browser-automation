import type { Page } from "playwright"
import { ensureKundensStartside } from "./navigation"

export interface ModuleOptions {
  maxIterations: number
  /** Kundens CVR – bruges fx til at gemme PDF'er under data/kvitteringer/{kundeCvr}/ */
  kundeCvr?: string
  /** Per-modul konfiguration (indkomstaar, exportFormat osv.) */
  moduleConfig?: Record<string, unknown>
}

export interface ModuleResult {
  moduleName: string
  itemsProcessed: number
  errors: string[]
}

export type SkatModule = (
  page: Page,
  options: ModuleOptions,
) => Promise<ModuleResult>

const DEFAULT_OPTIONS: ModuleOptions = {
  maxIterations: 3,
}

export async function runModule(
  page: Page,
  moduleFn: SkatModule,
  options?: Partial<ModuleOptions>,
): Promise<ModuleResult> {
  const opts: ModuleOptions = { ...DEFAULT_OPTIONS, ...options }

  await ensureKundensStartside(page)

  const result = await moduleFn(page, opts)

  await ensureKundensStartside(page)

  console.log(`\n[MODULE] ${result.moduleName} afsluttet:`)
  console.log(`         Behandlet: ${result.itemsProcessed} element(er)`)
  if (result.errors.length > 0) {
    console.log(`         Fejl: ${result.errors.length}`)
    result.errors.forEach((e, i) => console.log(`           ${i + 1}. ${e}`))
  }

  return result
}
