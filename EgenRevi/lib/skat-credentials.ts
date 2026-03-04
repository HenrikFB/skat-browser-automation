import fs from "fs/promises"
import path from "path"
import type { Kunde } from "./types"

const SKAT_CREDENTIALS_PATH = path.join(process.cwd(), "data", "skat-credentials.json")

export interface SkatKunde {
  cvr: string
  navn: string
}

export interface SkatCredentialsFile {
  revisor: { cvr: string; tastselvKode?: string; navn: string }
  kunder: SkatKunde[]
}

let cache: SkatCredentialsFile | null = null

export async function loadSkatCredentials(): Promise<SkatCredentialsFile | null> {
  if (cache) return cache
  try {
    const raw = await fs.readFile(SKAT_CREDENTIALS_PATH, "utf-8")
    const parsed = JSON.parse(raw) as SkatCredentialsFile
    if (parsed?.kunder && Array.isArray(parsed.kunder)) {
      cache = parsed
      return parsed
    }
  } catch {
    // fil findes ikke eller er ugyldig
  }
  return null
}

/** Returnerer kunder fra skat-credentials.json som Kunde[] (med default-felter). */
export async function getKunderFromSkatCredentials(): Promise<Kunde[]> {
  const creds = await loadSkatCredentials()
  if (!creds?.kunder?.length) return []

  return creds.kunder.map((k) => ({
    id: `skat-${k.cvr}`,
    cvr: k.cvr,
    navn: k.navn,
    loginMetode: "tastselv" as const,
    synkroniseretDato: "",
    aktiv: true,
  }))
}

export function clearSkatCredentialsCache(): void {
  cache = null
}
