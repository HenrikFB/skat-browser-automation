import type { SkatModule } from "./module-runner.js";
import { erhvervsskatteoplysninger } from "./modules/erhvervsskatteoplysninger.js";
import { momsKvitteringer } from "./modules/moms-kvitteringer.js";
import { selskabsskatOplysningsskema } from "./modules/selskabsskat-oplysningsskema.js";

export const MODULE_MAP: Record<string, SkatModule> = {
  erhvervsskatteoplysninger,
  momskvitteringer: momsKvitteringer,
  selskabsskat: selskabsskatOplysningsskema,
};

export function getModule(name: string): SkatModule | undefined {
  return MODULE_MAP[name];
}

export function getAvailableModuleNames(): string[] {
  return Object.keys(MODULE_MAP);
}
