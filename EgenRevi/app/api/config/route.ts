import { NextResponse } from "next/server"
import { configManager, appConfigSchema } from "@/lib/config"

export async function GET() {
  const config = await configManager.get()
  return NextResponse.json(config)
}

export async function PUT(req: Request) {
  const body = await req.json()
  const result = appConfigSchema.safeParse(body)

  if (!result.success) {
    return NextResponse.json(
      { error: "Ugyldig konfiguration", issues: result.error.issues },
      { status: 400 },
    )
  }

  const updated = await configManager.update(result.data)
  return NextResponse.json(updated)
}
