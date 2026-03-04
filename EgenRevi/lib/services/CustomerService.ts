import { customerRepository } from "../repositories"
import { skatScraper } from "../scrapers"
import { getKunderFromSkatCredentials } from "../skat-credentials"

export class CustomerService {
  async syncKundeliste(revisorCvr: string, tastselvKode: string) {
    const kunderFromSkat = await skatScraper.syncKundeliste(
      revisorCvr,
      tastselvKode,
    )

    const resultater = []
    for (const k of kunderFromSkat) {
      const kunde = await customerRepository.upsert({
        cvr: k.cvr,
        navn: k.navn,
        loginMetode: "tastselv",
        synkroniseretDato: new Date().toISOString(),
        aktiv: true,
      })
      resultater.push(kunde)
    }

    return resultater
  }

  /** Returnerer kunder: først fra skat-credentials.json (rigtige kunder), merged med DB ved samme CVR. */
  async getAlleKunder() {
    const fraSkat = await getKunderFromSkatCredentials()
    if (fraSkat.length > 0) {
      const fraDb = await customerRepository.findAll()
      const dbByCvr = new Map(fraDb.map((k) => [k.cvr, k]))
      return fraSkat.map((k) => {
        const db = dbByCvr.get(k.cvr)
        if (db) {
          return { ...k, id: db.id, synkroniseretDato: db.synkroniseretDato, tastselvKode: db.tastselvKode }
        }
        return k
      })
    }
    return customerRepository.findAll()
  }
}

export const customerService = new CustomerService()
