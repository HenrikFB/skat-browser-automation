import type {
  MomsindberetningRaekke,
  ErhvervsselvangivelseRaekke,
  UdloebsdatoRaekke,
  Kunde,
} from "../types"

export interface ISkatScraper {
  syncKundeliste(revisorCvr: string, tastselvKode: string): Promise<{
    cvr: string
    navn: string
  }[]>

  getMomsindberetning(kunde: Kunde): Promise<MomsindberetningRaekke[]>
  getErhvervsselvangivelse(kunde: Kunde): Promise<ErhvervsselvangivelseRaekke[]>
  getUdloebsdato(kunde: Kunde): Promise<UdloebsdatoRaekke[]>
}
