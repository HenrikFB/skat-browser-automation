export type LoginMetode = "tastselv" | "mitid"

export interface Kunde {
  id: string
  cvr: string
  navn: string
  tastselvKode?: string
  loginMetode: LoginMetode
  synkroniseretDato: string
  aktiv: boolean
}

export type JobStatus = "pending" | "awaiting_login" | "running" | "completed" | "failed"

export type ModulNavn =
  | "e_indkomst"
  | "erhvervsselvangivelser"
  | "erhvervsskatteoplysninger"
  | "fuldstaendighedsrapport"
  | "loensumsafgiftsindberetning"
  | "loensumsafgiftskvitteringer"
  | "momsindberetning"
  | "momskvitteringer"
  | "private_aarsopgoerelser"
  | "r75"
  | "registreringsbevis"
  | "regnskabsaar"
  | "skattekonto"
  | "transfer_pricing"
  | "udbytteindberetning"
  | "udbyttekvitteringer"
  | "udloebsdato_cpr"
  | "udloebsdato_cvr"

export const ALL_MODUL_NAVNE: ModulNavn[] = [
  "e_indkomst",
  "erhvervsselvangivelser",
  "erhvervsskatteoplysninger",
  "fuldstaendighedsrapport",
  "loensumsafgiftsindberetning",
  "loensumsafgiftskvitteringer",
  "momsindberetning",
  "momskvitteringer",
  "private_aarsopgoerelser",
  "r75",
  "registreringsbevis",
  "regnskabsaar",
  "skattekonto",
  "transfer_pricing",
  "udbytteindberetning",
  "udbyttekvitteringer",
  "udloebsdato_cpr",
  "udloebsdato_cvr",
]

export interface AppConfig {
  maxConcurrentWorkers: number
  headless: boolean
  loginMetode: LoginMetode
  defaultMaxIterations: number
  timeoutMs: number
  enabledModules: ModulNavn[]
}

export interface JobRequest {
  modules: ModulNavn[]
  customerCvrs: string[]
}

export interface Job {
  id: string
  modules: ModulNavn[]
  customerCvrs: string[]
  status: JobStatus
  oprettetDato: string
  startDato?: string
  afsluttetDato?: string
  fejlBesked?: string
  progress?: {
    total: number
    completed: number
    failed: number
  }
}

export interface MomsindberetningRaekke {
  cvr: string
  navn: string
  periode: string
  frist: string
  status: "indberettet" | "mangler" | "overskredet"
}

export interface ErhvervsselvangivelseRaekke {
  cvr: string
  navn: string
  aar: number
  status: "indberettet" | "mangler" | "ikke_relevant"
}

export interface UdloebsdatoRaekke {
  cvr?: string
  cpr?: string
  navn: string
  udloebsDato: string
  dagetilbage: number
  type: "erhverv" | "borger"
}

export interface JobResultat<T = unknown> {
  id: string
  jobId: string
  kundeId: string
  modulNavn: ModulNavn
  data: T
  hentetDato: string
  rawScreenshot?: string
}
