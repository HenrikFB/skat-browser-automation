import fs from "fs/promises"
import path from "path"
import { randomUUID } from "crypto"
import type { ICustomerRepository } from "../interfaces"
import type { Kunde } from "../../types"

const DB_PATH = path.join(process.cwd(), "data", "customers.json")

async function readDB(): Promise<Kunde[]> {
  try {
    const raw = await fs.readFile(DB_PATH, "utf-8")
    return JSON.parse(raw)
  } catch {
    return []
  }
}

async function writeDB(data: Kunde[]): Promise<void> {
  await fs.mkdir(path.dirname(DB_PATH), { recursive: true })
  await fs.writeFile(DB_PATH, JSON.stringify(data, null, 2))
}

export class LocalFileCustomerRepository implements ICustomerRepository {
  async findAll(): Promise<Kunde[]> {
    return readDB()
  }

  async findById(id: string): Promise<Kunde | null> {
    const kunder = await readDB()
    return kunder.find((k) => k.id === id) ?? null
  }

  async findByCvr(cvr: string): Promise<Kunde | null> {
    const kunder = await readDB()
    return kunder.find((k) => k.cvr === cvr) ?? null
  }

  async upsert(kundeData: Omit<Kunde, "id">): Promise<Kunde> {
    const kunder = await readDB()
    const eksisterende = kunder.findIndex((k) => k.cvr === kundeData.cvr)

    if (eksisterende >= 0) {
      kunder[eksisterende] = { ...kunder[eksisterende], ...kundeData }
      await writeDB(kunder)
      return kunder[eksisterende]
    }

    const nyKunde: Kunde = { id: randomUUID(), ...kundeData }
    await writeDB([...kunder, nyKunde])
    return nyKunde
  }

  async updateSynkroniseretDato(id: string, dato: string): Promise<void> {
    const kunder = await readDB()
    const idx = kunder.findIndex((k) => k.id === id)
    if (idx >= 0) {
      kunder[idx].synkroniseretDato = dato
      await writeDB(kunder)
    }
  }

  async deleteById(id: string): Promise<void> {
    const kunder = await readDB()
    await writeDB(kunder.filter((k) => k.id !== id))
  }
}
