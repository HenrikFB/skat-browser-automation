import { jobRepository } from "../repositories"
import { jobOrchestrator } from "../orchestrator"
import type { ModulNavn } from "../types"

export class JobService {
  async startJob(modules: ModulNavn[], customerCvrs: string[]) {
    const job = await jobRepository.create({
      modules,
      customerCvrs,
      status: "pending",
    })

    jobOrchestrator.executeJob(job.id, modules, customerCvrs)

    return job
  }
}

export const jobService = new JobService()
