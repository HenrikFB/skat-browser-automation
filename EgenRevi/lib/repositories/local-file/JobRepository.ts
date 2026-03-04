import fs from "fs/promises"
import path from "path"
import { randomUUID } from "crypto"
import type { IJobRepository } from "../interfaces"
import type { Job } from "../../types"

const DB_PATH = path.join(process.cwd(), "data", "jobs.json")

async function readDB(): Promise<Job[]> {
  try {
    const raw = await fs.readFile(DB_PATH, "utf-8")
    return JSON.parse(raw)
  } catch {
    return []
  }
}

async function writeDB(data: Job[]): Promise<void> {
  await fs.mkdir(path.dirname(DB_PATH), { recursive: true })
  await fs.writeFile(DB_PATH, JSON.stringify(data, null, 2))
}

export class LocalFileJobRepository implements IJobRepository {
  async findAll(): Promise<Job[]> {
    return readDB()
  }

  async findById(id: string): Promise<Job | null> {
    const jobs = await readDB()
    return jobs.find((j) => j.id === id) ?? null
  }

  async findByStatus(status: Job["status"]): Promise<Job[]> {
    const jobs = await readDB()
    return jobs.filter((j) => j.status === status)
  }

  async create(jobData: Omit<Job, "id" | "oprettetDato">): Promise<Job> {
    const jobs = await readDB()
    const nytJob: Job = {
      id: randomUUID(),
      oprettetDato: new Date().toISOString(),
      ...jobData,
    }
    await writeDB([...jobs, nytJob])
    return nytJob
  }

  async updateStatus(
    id: string,
    status: Job["status"],
    fejlBesked?: string,
  ): Promise<void> {
    const jobs = await readDB()
    const idx = jobs.findIndex((j) => j.id === id)
    if (idx >= 0) {
      jobs[idx].status = status
      if (fejlBesked) jobs[idx].fejlBesked = fejlBesked
      if (status === "running") jobs[idx].startDato = new Date().toISOString()
      if (status === "completed" || status === "failed")
        jobs[idx].afsluttetDato = new Date().toISOString()
      await writeDB(jobs)
    }
  }

  async updateProgress(
    id: string,
    progress: NonNullable<Job["progress"]>,
  ): Promise<void> {
    const jobs = await readDB()
    const idx = jobs.findIndex((j) => j.id === id)
    if (idx >= 0) {
      jobs[idx].progress = progress
      await writeDB(jobs)
    }
  }
}
