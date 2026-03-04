import type { ModulNavn } from "../types"
import type { SkatModule } from "../../scripts/helpers/module-runner"
import { erhvervsskatteoplysninger } from "../../scripts/modules/erhvervsskatteoplysninger"
import { momsKvitteringer } from "../../scripts/modules/moms-kvitteringer"

const moduleMap: Partial<Record<ModulNavn, SkatModule>> = {
  erhvervsskatteoplysninger,
  momskvitteringer: momsKvitteringer,
}

export function getSkatModule(id: ModulNavn): SkatModule | null {
  return moduleMap[id] ?? null
}

export function isModuleRunnable(id: ModulNavn): boolean {
  return id in moduleMap
}
