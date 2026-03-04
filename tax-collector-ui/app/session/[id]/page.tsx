"use client";

import { useEffect, useState, useCallback, useRef, use } from "react";
import { useSearchParams } from "next/navigation";
import {
  getSession,
  retryFailed,
  runJob,
  runKundeliste,
  testRestoreSession,
  TEST_CUSTOMERS,
  AVAILABLE_MODULES,
  type SessionResponse,
  type RestoreTestResult,
} from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

function VncViewer({
  src,
  className,
  minHeight = "70vh",
}: {
  src: string;
  className?: string;
  minHeight?: string;
}) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    function onFsChange() {
      setIsFullscreen(!!document.fullscreenElement);
    }
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  function toggleFullscreen() {
    const el = iframeRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      el.requestFullscreen();
    }
  }

  return (
    <div className={`relative group ${className ?? ""}`}>
      <iframe
        ref={iframeRef}
        src={src}
        style={{ minHeight }}
        className="w-full rounded border bg-black"
        allow="clipboard-read; clipboard-write; fullscreen"
      />
      <button
        onClick={toggleFullscreen}
        className="absolute top-2 right-2 bg-black/70 hover:bg-black/90 text-white text-xs px-3 py-1.5 rounded opacity-0 group-hover:opacity-100 transition-opacity"
      >
        {isFullscreen ? "Afslut fullscreen" : "Fullscreen"}
      </button>
    </div>
  );
}

const STATUS_CONFIG: Record<
  string,
  {
    label: string;
    variant: "default" | "secondary" | "destructive" | "outline";
  }
> = {
  awaiting_login: { label: "Venter på MitID login...", variant: "secondary" },
  authenticated: { label: "Logget ind!", variant: "default" },
  running: { label: "Kører automatisering...", variant: "secondary" },
  ready: { label: "Færdig", variant: "outline" },
  expired: { label: "Udløbet", variant: "destructive" },
  error: { label: "Fejl", variant: "destructive" },
};

export default function SessionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const searchParams = useSearchParams();
  const vncUrl = searchParams.get("vncUrl") ?? undefined;

  const [session, setSession] = useState<SessionResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [startingKundeliste, setStartingKundeliste] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [autoRetry, setAutoRetry] = useState(true);
  const [testingRestore, setTestingRestore] = useState(false);
  const [restoreResult, setRestoreResult] = useState<RestoreTestResult | null>(null);

  const [selectedCustomers, setSelectedCustomers] = useState<Set<string>>(
    () => new Set(TEST_CUSTOMERS.map((c) => c.cvr)),
  );
  const [selectedModules, setSelectedModules] = useState<Set<string>>(
    () => new Set(AVAILABLE_MODULES.map((m) => m.id)),
  );

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const poll = useCallback(async () => {
    try {
      const data = await getSession(id);
      setSession(data);
      setError(null);
      return data.status;
    } catch {
      setError("Kunne ikke hente session status");
      return "error";
    }
  }, [id]);

  const startPolling = useCallback(
    (stopOn: string[]) => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      intervalRef.current = setInterval(async () => {
        const status = await poll();
        if (stopOn.includes(status)) {
          if (intervalRef.current) clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
      }, 2000);
    },
    [poll],
  );

  useEffect(() => {
    poll();
    startPolling(["authenticated", "ready", "error", "expired"]);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [poll, startPolling]);

  useEffect(() => {
    if (session?.status === "running") {
      startPolling(["ready", "error"]);
    }
  }, [session?.status, startPolling]);

  function toggleCustomer(cvr: string) {
    setSelectedCustomers((prev) => {
      const next = new Set(prev);
      if (next.has(cvr)) next.delete(cvr);
      else next.add(cvr);
      return next;
    });
  }

  function toggleModule(moduleId: string) {
    setSelectedModules((prev) => {
      const next = new Set(prev);
      if (next.has(moduleId)) next.delete(moduleId);
      else next.add(moduleId);
      return next;
    });
  }

  async function handleStartJob() {
    if (selectedCustomers.size === 0 || selectedModules.size === 0) return;
    setStarting(true);
    setError(null);
    try {
      await runJob(id, [...selectedModules], [...selectedCustomers], autoRetry);
      await poll();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Kunne ikke starte automatisering",
      );
    } finally {
      setStarting(false);
    }
  }

  async function handleRetryFailed() {
    setRetrying(true);
    setError(null);
    try {
      await retryFailed(id);
      await poll();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Kunne ikke starte retry",
      );
    } finally {
      setRetrying(false);
    }
  }

  async function handleStartKundeliste() {
    setStartingKundeliste(true);
    setError(null);
    try {
      await runKundeliste(id);
      await poll();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Kunne ikke starte kundeliste-job",
      );
    } finally {
      setStartingKundeliste(false);
    }
  }

  async function handleTestRestore() {
    setTestingRestore(true);
    setRestoreResult(null);
    setError(null);
    try {
      const result = await testRestoreSession(id);
      setRestoreResult(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Kunne ikke teste session restore",
      );
    } finally {
      setTestingRestore(false);
    }
  }

  const statusInfo =
    STATUS_CONFIG[session?.status ?? "awaiting_login"] ??
    STATUS_CONFIG.awaiting_login;
  const progress = session?.progress;
  const progressPct =
    progress && progress.total > 0
      ? Math.round((progress.completed / progress.total) * 100)
      : 0;

  return (
    <main className="min-h-screen flex items-start justify-center p-4 pt-8">
      <div className="w-full max-w-5xl flex flex-col gap-6">
        {/* Header card */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl">Session</CardTitle>
              <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
            </div>
            <CardDescription className="font-mono text-xs break-all">
              {id}
            </CardDescription>
          </CardHeader>
        </Card>

        {/* Awaiting login -- noVNC iframe */}
        {session?.status === "awaiting_login" &&
          (vncUrl || session.vncUrl) && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">MitID Login</CardTitle>
                <CardDescription>
                  Log ind med MitID herunder. Sessionen opdateres automatisk.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <VncViewer src={vncUrl || session.vncUrl!} />
                <p className="text-xs text-muted-foreground text-center mt-3 animate-pulse">
                  Poller status hvert 2. sekund...
                </p>
              </CardContent>
            </Card>
          )}

        {/* Authenticated -- configuration UI */}
        {session?.status === "authenticated" && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Konfiguration</CardTitle>
              <CardDescription>
                Vælg kunder og moduler. Tryk &quot;Start&quot; for at begynde
                automatisering.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-6">
              {/* Customer selection */}
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-medium">Kunder</h3>
                  <span className="text-xs text-muted-foreground">
                    {selectedCustomers.size} af {TEST_CUSTOMERS.length} valgt
                  </span>
                </div>
                <div className="grid gap-2">
                  {TEST_CUSTOMERS.map((c) => (
                    <label
                      key={c.cvr}
                      className="flex items-center gap-3 rounded-md border px-3 py-2 cursor-pointer hover:bg-muted/50 transition-colors"
                    >
                      <Checkbox
                        checked={selectedCustomers.has(c.cvr)}
                        onCheckedChange={() => toggleCustomer(c.cvr)}
                      />
                      <span className="font-mono text-sm">{c.cvr}</span>
                      <span className="text-sm text-muted-foreground">
                        {c.navn}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Module selection */}
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-medium">Moduler</h3>
                  <span className="text-xs text-muted-foreground">
                    {selectedModules.size} af {AVAILABLE_MODULES.length} valgt
                  </span>
                </div>
                <div className="grid gap-2">
                  {AVAILABLE_MODULES.map((m) => (
                    <label
                      key={m.id}
                      className="flex items-center gap-3 rounded-md border px-3 py-2 cursor-pointer hover:bg-muted/50 transition-colors"
                    >
                      <Checkbox
                        checked={selectedModules.has(m.id)}
                        onCheckedChange={() => toggleModule(m.id)}
                      />
                      <span className="text-sm">{m.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-3 rounded-md border px-3 py-2 cursor-pointer hover:bg-muted/50 transition-colors">
                <Checkbox
                  checked={autoRetry}
                  onCheckedChange={(checked) => setAutoRetry(checked === true)}
                />
                <div>
                  <span className="text-sm font-medium">Auto-retry fejlede opgaver</span>
                  <p className="text-xs text-muted-foreground">
                    Kører automatisk fejlede opgaver igen efter første kørsel
                  </p>
                </div>
              </label>

              <Button
                onClick={handleStartJob}
                disabled={
                  starting ||
                  startingKundeliste ||
                  retrying ||
                  selectedCustomers.size === 0 ||
                  selectedModules.size === 0
                }
                className="w-full"
                size="lg"
              >
                {starting
                  ? "Starter..."
                  : `Start automatisering (${selectedCustomers.size} × ${selectedModules.size})`}
              </Button>

              <div className="relative flex items-center gap-4 pt-2">
                <div className="flex-1 border-t" />
                <span className="text-xs text-muted-foreground">eller</span>
                <div className="flex-1 border-t" />
              </div>

              <Button
                variant="outline"
                onClick={handleStartKundeliste}
                disabled={starting || startingKundeliste}
                className="w-full"
                size="lg"
              >
                {startingKundeliste
                  ? "Henter kundeliste..."
                  : "Hent Kundeliste (egen virksomhed)"}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Running -- progress */}
        {session?.status === "running" && progress && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Kører automatisering</CardTitle>
              <CardDescription>
                {progress.currentCustomer && progress.currentModule
                  ? `${progress.currentModule} — ${progress.currentCustomer}`
                  : "Forbereder..."}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <Progress value={progressPct} className="h-3" />
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <span>
                  {progress.completed} / {progress.total} opgaver
                </span>
                <span>{progressPct}%</span>
              </div>
              {progress.failed > 0 && (
                <p className="text-sm text-destructive">
                  {progress.failed} fejlede
                </p>
              )}

              {/* Optionally show VNC during automation */}
              {(vncUrl || session.vncUrl) && (
                <details className="mt-2">
                  <summary className="text-sm cursor-pointer text-muted-foreground hover:text-foreground transition-colors">
                    Vis live browser
                  </summary>
                  <VncViewer
                    src={vncUrl || session.vncUrl!}
                    className="mt-2"
                    minHeight="50vh"
                  />
                </details>
              )}
            </CardContent>
          </Card>
        )}

        {/* Ready -- results */}
        {session?.status === "ready" && session.results && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Resultater</CardTitle>
              <CardDescription>
                {session.progress
                  ? `${session.progress.completed} opgaver afsluttet, ${session.progress.failed} fejlede${(session.progress.skipped ?? 0) > 0 ? `, ${session.progress.skipped} sprunget over` : ""}`
                  : "Automatisering afsluttet"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3">
                {session.results.map((r, i) => {
                  const isSkipped = r.status === "skipped";
                  const borderClass = r.success
                    ? "border-green-200 bg-green-50 dark:border-green-900 dark:bg-green-950"
                    : isSkipped
                      ? "border-zinc-200 bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900"
                      : "border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950";

                  return (
                    <div key={i} className={`rounded-md border px-4 py-3 ${borderClass}`}>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium">{r.moduleName}</p>
                          <p className="text-xs text-muted-foreground font-mono">
                            {r.customerCvr}
                          </p>
                        </div>
                        <div className="text-right">
                          <Badge
                            variant={r.success ? "outline" : isSkipped ? "secondary" : "destructive"}
                            className="mb-1"
                          >
                            {r.success ? "OK" : isSkipped ? "Sprunget over" : "Fejl"}
                          </Badge>
                          <p className="text-xs text-muted-foreground">
                            {r.itemsProcessed} element(er)
                          </p>
                        </div>
                      </div>
                      {r.errors.length > 0 && (
                        <div className={`mt-2 text-xs ${isSkipped ? "text-muted-foreground" : "text-destructive"}`}>
                          {r.errors.map((e, j) => (
                            <p key={j}>{e}</p>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {session.results.some((r) => r.status === "failed") && (
                <Button
                  variant="default"
                  onClick={handleRetryFailed}
                  disabled={retrying || startingKundeliste}
                  className="w-full mt-4"
                  size="lg"
                >
                  {retrying
                    ? "Kører fejlede opgaver igen..."
                    : `Kør fejlede opgaver igen (${session.results.filter((r) => r.status === "failed").length})`}
                </Button>
              )}

              <div className="mt-4 flex gap-3">
                <Button variant="outline" asChild className="flex-1">
                  <a href="/">Ny session</a>
                </Button>
                <Button
                  variant="outline"
                  onClick={handleStartKundeliste}
                  disabled={startingKundeliste}
                  className="flex-1"
                >
                  {startingKundeliste
                    ? "Henter kundeliste..."
                    : "Hent Kundeliste"}
                </Button>
              </div>

              <div className="relative flex items-center gap-4 pt-2">
                <div className="flex-1 border-t" />
                <span className="text-xs text-muted-foreground">test</span>
                <div className="flex-1 border-t" />
              </div>

              <Button
                variant="secondary"
                onClick={handleTestRestore}
                disabled={testingRestore}
                className="w-full"
                size="sm"
              >
                {testingRestore
                  ? "Tester session restore..."
                  : "Test Session Restore (storageState)"}
              </Button>

              {restoreResult && (
                <div
                  className={`rounded-md border px-4 py-3 text-sm ${
                    restoreResult.success
                      ? "border-green-200 bg-green-50 dark:border-green-900 dark:bg-green-950"
                      : "border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950"
                  }`}
                >
                  <p className="font-medium">
                    {restoreResult.success ? "Succes!" : "Fejlet"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {restoreResult.message}
                  </p>
                  {restoreResult.landedUrl && (
                    <p className="text-xs font-mono mt-1 break-all">
                      URL: {restoreResult.landedUrl}
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Ready without results (old-style profile selection) */}
        {session?.status === "ready" && !session.results && (
          <Card>
            <CardContent className="pt-6 flex flex-col gap-3 items-center text-center">
              <p className="text-sm text-muted-foreground">
                Session klar. Ingen automatisering kørt endnu.
              </p>
              <Button
                variant="outline"
                onClick={handleStartKundeliste}
                disabled={startingKundeliste}
              >
                {startingKundeliste
                  ? "Henter kundeliste..."
                  : "Hent Kundeliste (egen virksomhed)"}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Expired */}
        {session?.status === "expired" && (
          <Card>
            <CardContent className="pt-6 flex flex-col gap-3 items-center text-center">
              <p className="text-muted-foreground">
                Sessionen udløb efter 5 minutter uden login.
              </p>
              <Button variant="outline" asChild>
                <a href="/">Start ny session</a>
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Error */}
        {error && (
          <Card className="border-destructive">
            <CardContent className="pt-6">
              <p className="text-sm text-destructive text-center">{error}</p>
            </CardContent>
          </Card>
        )}
      </div>
    </main>
  );
}
