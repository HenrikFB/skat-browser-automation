import { NextRequest, NextResponse } from "next/server"
import { moduleConfigManager } from "@/lib/modules/config-manager"
import { getModule } from "@/lib/modules"
import type { ModulNavn } from "@/lib/types"

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const mod = getModule(id as ModulNavn)
  if (!mod) {
    return NextResponse.json({ error: "Modul ikke fundet" }, { status: 404 })
  }

  const config = await moduleConfigManager.get(id as ModulNavn)
  return NextResponse.json(config)
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const mod = getModule(id as ModulNavn)
  if (!mod) {
    return NextResponse.json({ error: "Modul ikke fundet" }, { status: 404 })
  }

  try {
    const body = await request.json()
    const updated = await moduleConfigManager.update(id as ModulNavn, body)
    return NextResponse.json(updated)
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Ugyldig konfiguration" },
      { status: 400 },
    )
  }
}
