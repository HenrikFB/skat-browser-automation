import type { Kunde, Job, JobResultat, ModulNavn } from "../types"

export interface ICustomerRepository {
  findAll(): Promise<Kunde[]>
  findById(id: string): Promise<Kunde | null>
  findByCvr(cvr: string): Promise<Kunde | null>
  upsert(kunde: Omit<Kunde, "id">): Promise<Kunde>
  updateSynkroniseretDato(id: string, dato: string): Promise<void>
  deleteById(id: string): Promise<void>
}

export interface IJobRepository {
  findAll(): Promise<Job[]>
  findById(id: string): Promise<Job | null>
  findByStatus(status: Job["status"]): Promise<Job[]>
  create(job: Omit<Job, "id" | "oprettetDato">): Promise<Job>
  updateStatus(id: string, status: Job["status"], fejlBesked?: string): Promise<void>
  updateProgress(id: string, progress: NonNullable<Job["progress"]>): Promise<void>
}

export interface IResultRepository {
  findByJobId(jobId: string): Promise<JobResultat[]>
  findByKundeOgModul(kundeId: string, modul: ModulNavn): Promise<JobResultat | null>
  findLatestByModul(modul: ModulNavn): Promise<JobResultat[]>
  create(resultat: Omit<JobResultat, "id" | "hentetDato">): Promise<JobResultat>
  deleteByJobId(jobId: string): Promise<void>
}
