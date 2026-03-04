import { NextResponse } from "next/server"
import { customerService } from "@/lib/services/CustomerService"

export async function POST(req: Request) {
  const { revisorCvr, tastselvKode } = await req.json()
  const kunder = await customerService.syncKundeliste(
    revisorCvr,
    tastselvKode,
  )
  return NextResponse.json({ synkroniseret: kunder.length, kunder })
}
