import Link from "next/link"
import { customerRepository } from "@/lib/repositories"
import { jobRepository } from "@/lib/repositories"
import { configManager } from "@/lib/config"
import { getImplementedModules } from "@/lib/modules"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Users, FileText, FileCheck, Clock, Settings, Play, Blocks } from "lucide-react"

export const dynamic = "force-dynamic"

export default async function DashboardPage() {
  const kunder = await customerRepository.findAll()
  const jobs = await jobRepository.findAll()
  const config = await configManager.get()
  const implemented = getImplementedModules()
  const recentJobs = jobs.slice(-5).reverse()
  const runningJobs = jobs.filter((j) => j.status === "running")

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Oversigt over kunder, jobs og konfiguration
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Kunder</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{kunder.length}</div>
            <p className="text-xs text-muted-foreground">
              aktive virksomheder
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Jobs kørt</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{jobs.length}</div>
            <p className="text-xs text-muted-foreground">
              {runningJobs.length > 0
                ? `${runningJobs.length} kører nu`
                : "ingen aktive"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Moduler</CardTitle>
            <Blocks className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{implemented.length} / 18</div>
            <p className="text-xs text-muted-foreground">implementeret</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Workers</CardTitle>
            <Settings className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {config.maxConcurrentWorkers}
            </div>
            <p className="text-xs text-muted-foreground">
              {config.loginMetode === "mitid" ? "MitID" : "TastSelv"} /{" "}
              {config.headless ? "headless" : "headed"}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="flex gap-3">
        <Link href="/jobs/opret">
          <Button>
            <Play className="mr-2 h-4 w-4" />
            Opret nyt job
          </Button>
        </Link>
        <Link href="/indstillinger">
          <Button variant="outline">
            <Settings className="mr-2 h-4 w-4" />
            Indstillinger
          </Button>
        </Link>
      </div>

      {recentJobs.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Seneste jobs</CardTitle>
              <Link href="/jobs">
                <Button variant="ghost" size="sm">
                  Se alle
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {recentJobs.map((job) => (
                <div
                  key={job.id}
                  className="flex items-center justify-between rounded-md border p-3"
                >
                  <div className="flex items-center gap-3">
                    <Badge
                      variant={
                        job.status === "completed"
                          ? "default"
                          : job.status === "failed"
                            ? "destructive"
                            : "secondary"
                      }
                    >
                      {job.status}
                    </Badge>
                    <div>
                      <span className="font-medium text-sm">
                        {job.modules.join(", ")}
                      </span>
                      <span className="ml-2 text-xs text-muted-foreground">
                        {job.customerCvrs.length} kunde(r)
                      </span>
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {new Date(job.oprettetDato).toLocaleString("da-DK")}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
