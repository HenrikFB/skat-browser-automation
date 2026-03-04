import { NextResponse } from "next/server"
import { jobService } from "@/lib/services/JobService"
import { jobRepository } from "@/lib/repositories"
import type { ModulNavn } from "@/lib/types"

export async function POST(req: Request) {
  const body = await req.json()
  const { modules, customerCvrs } = body as {
    modules: ModulNavn[]
    customerCvrs: string[]
  }

  if (!modules?.length || !customerCvrs?.length) {
    return NextResponse.json(
      { error: "modules og customerCvrs er påkrævet" },
      { status: 400 },
    )
  }

  const job = await jobService.startJob(modules, customerCvrs)
  return NextResponse.json(job, { status: 201 })
}

export async function GET() {
  const jobs = await jobRepository.findAll()
  return NextResponse.json(jobs)
}
