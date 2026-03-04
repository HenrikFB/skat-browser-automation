import { NextResponse } from "next/server"
import { jobRepository, resultRepository } from "@/lib/repositories"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const job = await jobRepository.findById(id)
  if (!job) {
    return NextResponse.json({ error: "Ikke fundet" }, { status: 404 })
  }

  const resultater = await resultRepository.findByJobId(id)
  return NextResponse.json({ job, resultater })
}
