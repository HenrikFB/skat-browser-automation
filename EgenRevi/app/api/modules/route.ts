import { NextResponse } from "next/server"
import { getAllModules } from "@/lib/modules"

export async function GET() {
  const modules = getAllModules()
  return NextResponse.json(modules)
}
