import type { ISkatScraper } from "../interfaces"
import type {
  Kunde,
  MomsindberetningRaekke,
  ErhvervsselvangivelseRaekke,
  UdloebsdatoRaekke,
} from "../../types"

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export class MockSkatScraper implements ISkatScraper {
  async syncKundeliste(_revisorCvr: string, _tastselvKode: string) {
    await delay(1500)

    return [
      { cvr: "12345678", navn: "Demo Virksomhed A/S" },
      { cvr: "23456789", navn: "Test Byg & Anlæg ApS" },
      { cvr: "34567890", navn: "Eksempel Handel v/John Doe" },
      { cvr: "45678901", navn: "Sample Consulting IVS" },
      { cvr: "56789012", navn: "Nordic Services ApS" },
    ]
  }

  async getMomsindberetning(
    kunde: Kunde,
  ): Promise<MomsindberetningRaekke[]> {
    await delay(800)

    return [
      {
        cvr: kunde.cvr,
        navn: kunde.navn,
        periode: "Jan-Mar 2025",
        frist: "2025-05-01",
        status: "indberettet",
      },
      {
        cvr: kunde.cvr,
        navn: kunde.navn,
        periode: "Apr-Jun 2025",
        frist: "2025-08-01",
        status: "mangler",
      },
    ]
  }

  async getErhvervsselvangivelse(
    kunde: Kunde,
  ): Promise<ErhvervsselvangivelseRaekke[]> {
    await delay(600)

    return [
      {
        cvr: kunde.cvr,
        navn: kunde.navn,
        aar: 2024,
        status: "indberettet",
      },
      {
        cvr: kunde.cvr,
        navn: kunde.navn,
        aar: 2023,
        status: "indberettet",
      },
    ]
  }

  async getUdloebsdato(kunde: Kunde): Promise<UdloebsdatoRaekke[]> {
    await delay(400)

    const udloebsDato = "2026-06-15"
    const dagetilbage = Math.ceil(
      (new Date(udloebsDato).getTime() - Date.now()) / (1000 * 60 * 60 * 24),
    )

    return [
      {
        cvr: kunde.cvr,
        navn: kunde.navn,
        udloebsDato,
        dagetilbage,
        type: "erhverv",
      },
    ]
  }
}
