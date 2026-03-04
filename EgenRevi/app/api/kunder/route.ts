import { NextResponse } from "next/server"
import { customerService } from "@/lib/services/CustomerService"

export async function GET() {
  const kunder = await customerService.getAlleKunder()
  return NextResponse.json(kunder)
}
