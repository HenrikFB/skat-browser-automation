import { jobRepository } from "../repositories"
import { audit } from "../audit"
import { automationEngine } from "../automation"
import type { ModulNavn } from "../types"

export class JobOrchestrator {
  async executeJob(
    jobId: string,
    modules: ModulNavn[],
    customerCvrs: string[],
  ): Promise<void> {
    audit.jobStarted(jobId, modules, customerCvrs)

    try {
      await automationEngine.run(jobId, modules, customerCvrs)
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : "Ukendt fejl"
      audit.jobFailed(jobId, errMsg)
      await jobRepository.updateStatus(jobId, "failed", errMsg)
    }
  }
}

export const jobOrchestrator = new JobOrchestrator()
