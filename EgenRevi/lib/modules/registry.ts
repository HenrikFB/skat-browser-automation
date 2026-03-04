import type { ModulNavn } from "../types"
import type { ModuleDefinition } from "./types"
import {
  erhvervsskatteoplysningerDefaultConfig,
  erhvervsskatteoplysningerConfigFields,
} from "./configs/erhvervsskatteoplysninger"
import {
  momskvitteringerDefaultConfig,
  momskvitteringerConfigFields,
} from "./configs/momskvitteringer"

const STUB_DEFAULT: Record<string, unknown> = { maxIterations: 50 }

const modules: ModuleDefinition[] = [
  {
    id: "e_indkomst",
    displayName: "E-indkomst",
    description: "Hent e-indkomstoplysninger for kunder",
    category: "indkomst",
    status: "stub",
    defaultConfig: STUB_DEFAULT,
    configFields: [],
  },
  {
    id: "erhvervsselvangivelser",
    displayName: "Erhvervsselvangivelser",
    description: "Hent erhvervsselvangivelser og status",
    category: "skat",
    status: "stub",
    defaultConfig: STUB_DEFAULT,
    configFields: [],
  },
  {
    id: "erhvervsskatteoplysninger",
    displayName: "Erhvervsskatteoplysninger",
    description: "Hent skatteoplysninger for erhverv",
    category: "skat",
    status: "implemented",
    defaultConfig: erhvervsskatteoplysningerDefaultConfig,
    configFields: erhvervsskatteoplysningerConfigFields,
  },
  {
    id: "fuldstaendighedsrapport",
    displayName: "Fuldstændighedsrapport",
    description: "Hent fuldstændighedsrapporter",
    category: "skat",
    status: "stub",
    defaultConfig: STUB_DEFAULT,
    configFields: [],
  },
  {
    id: "loensumsafgiftsindberetning",
    displayName: "Lønsumsafgiftsindberetning",
    description: "Hent lønsumsafgiftsindberetninger",
    category: "moms",
    status: "stub",
    defaultConfig: STUB_DEFAULT,
    configFields: [],
  },
  {
    id: "loensumsafgiftskvitteringer",
    displayName: "Lønsumsafgiftskvitteringer",
    description: "Hent kvitteringer for lønsumsafgift",
    category: "moms",
    status: "stub",
    defaultConfig: STUB_DEFAULT,
    configFields: [],
  },
  {
    id: "momsindberetning",
    displayName: "Momsindberetning",
    description: "Hent momsindberetninger og status",
    category: "moms",
    status: "stub",
    defaultConfig: STUB_DEFAULT,
    configFields: [],
  },
  {
    id: "momskvitteringer",
    displayName: "Momskvitteringer",
    description: "Download momskvitteringer som PDF",
    category: "moms",
    status: "implemented",
    defaultConfig: momskvitteringerDefaultConfig,
    configFields: momskvitteringerConfigFields,
  },
  {
    id: "private_aarsopgoerelser",
    displayName: "Private årsopgørelser",
    description: "Hent private årsopgørelser",
    category: "skat",
    status: "stub",
    defaultConfig: STUB_DEFAULT,
    configFields: [],
  },
  {
    id: "r75",
    displayName: "R75",
    description: "Hent R75-oplysninger",
    category: "skat",
    status: "stub",
    defaultConfig: STUB_DEFAULT,
    configFields: [],
  },
  {
    id: "registreringsbevis",
    displayName: "Registreringsbevis",
    description: "Hent registreringsbevis for virksomheder",
    category: "registrering",
    status: "stub",
    defaultConfig: STUB_DEFAULT,
    configFields: [],
  },
  {
    id: "regnskabsaar",
    displayName: "Regnskabsår",
    description: "Hent regnskabsårsoplysninger",
    category: "registrering",
    status: "stub",
    defaultConfig: STUB_DEFAULT,
    configFields: [],
  },
  {
    id: "skattekonto",
    displayName: "Skattekonto",
    description: "Hent skattekonto-oversigt",
    category: "skat",
    status: "stub",
    defaultConfig: STUB_DEFAULT,
    configFields: [],
  },
  {
    id: "transfer_pricing",
    displayName: "Transfer pricing",
    description: "Hent transfer pricing-dokumentation",
    category: "skat",
    status: "stub",
    defaultConfig: STUB_DEFAULT,
    configFields: [],
  },
  {
    id: "udbytteindberetning",
    displayName: "Udbytteindberetning",
    description: "Hent udbytteindberetninger",
    category: "indkomst",
    status: "stub",
    defaultConfig: STUB_DEFAULT,
    configFields: [],
  },
  {
    id: "udbyttekvitteringer",
    displayName: "Udbyttekvitteringer",
    description: "Hent kvitteringer for udbytteindberetning",
    category: "indkomst",
    status: "stub",
    defaultConfig: STUB_DEFAULT,
    configFields: [],
  },
  {
    id: "udloebsdato_cpr",
    displayName: "Udløbsdato (CPR)",
    description: "Tjek udløbsdatoer for TastSelv-koder (CPR)",
    category: "registrering",
    status: "stub",
    defaultConfig: STUB_DEFAULT,
    configFields: [],
  },
  {
    id: "udloebsdato_cvr",
    displayName: "Udløbsdato (CVR)",
    description: "Tjek udløbsdatoer for TastSelv-koder (CVR)",
    category: "registrering",
    status: "stub",
    defaultConfig: STUB_DEFAULT,
    configFields: [],
  },
]

export function getModule(id: ModulNavn): ModuleDefinition | undefined {
  return modules.find((m) => m.id === id)
}

export function getAllModules(): ModuleDefinition[] {
  return [...modules]
}

export function getImplementedModules(): ModuleDefinition[] {
  return modules.filter((m) => m.status === "implemented")
}

export function getModulesByCategory(category: string): ModuleDefinition[] {
  return modules.filter((m) => m.category === category)
}
