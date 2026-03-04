import fs from "fs/promises"
import path from "path"
import { randomUUID } from "crypto"
import type { IResultRepository } from "../interfaces"
import type { JobResultat, ModulNavn } from "../../types"

const DB_PATH = path.join(process.cwd(), "data", "results.json")

async function readDB(): Promise<JobResultat[]> {
  try {
    const raw = await fs.readFile(DB_PATH, "utf-8")
    return JSON.parse(raw)
  } catch {
    return []
  }
}

async function writeDB(data: JobResultat[]): Promise<void> {
  await fs.mkdir(path.dirname(DB_PATH), { recursive: true })
  await fs.writeFile(DB_PATH, JSON.stringify(data, null, 2))
}

export class LocalFileResultRepository implements IResultRepository {
  async findByJobId(jobId: string): Promise<JobResultat[]> {
    const resultater = await readDB()
    return resultater.filter((r) => r.jobId === jobId)
  }

  async findByKundeOgModul(
    kundeId: string,
    modul: ModulNavn,
  ): Promise<JobResultat | null> {
    const resultater = await readDB()
    return (
      resultater.find(
        (r) => r.kundeId === kundeId && r.modulNavn === modul,
      ) ?? null
    )
  }

  async findLatestByModul(modul: ModulNavn): Promise<JobResultat[]> {
    const resultater = await readDB()
    return resultater
      .filter((r) => r.modulNavn === modul)
      .sort(
        (a, b) =>
          new Date(b.hentetDato).getTime() - new Date(a.hentetDato).getTime(),
      )
  }

  async create(
    resultatData: Omit<JobResultat, "id" | "hentetDato">,
  ): Promise<JobResultat> {
    const resultater = await readDB()
    const nytResultat: JobResultat = {
      id: randomUUID(),
      hentetDato: new Date().toISOString(),
      ...resultatData,
    }
    await writeDB([...resultater, nytResultat])
    return nytResultat
  }

  async deleteByJobId(jobId: string): Promise<void> {
    const resultater = await readDB()
    await writeDB(resultater.filter((r) => r.jobId !== jobId))
  }
}
