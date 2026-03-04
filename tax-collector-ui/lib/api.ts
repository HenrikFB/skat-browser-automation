const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export interface JobProgress {
  total: number;
  completed: number;
  failed: number;
  skipped?: number;
  currentCustomer?: string;
  currentModule?: string;
}

export type TaskStatus = "success" | "failed" | "skipped";

export interface TaskResult {
  customerCvr: string;
  moduleName: string;
  success: boolean;
  status?: TaskStatus;
  itemsProcessed: number;
  errors: string[];
}

export interface SessionResponse {
  id: string;
  status:
    | "awaiting_login"
    | "authenticated"
    | "running"
    | "ready"
    | "expired"
    | "error";
  vncUrl?: string;
  customerCvr?: string;
  currentUrl?: string;
  progress?: JobProgress;
  results?: TaskResult[];
}

export async function createSession(): Promise<SessionResponse> {
  const res = await fetch(`${API_URL}/sessions`, { method: "POST" });
  if (!res.ok) throw new Error(`Failed to create session: ${res.statusText}`);
  return res.json();
}

export async function getSession(id: string): Promise<SessionResponse> {
  const res = await fetch(`${API_URL}/sessions/${id}`);
  if (!res.ok) throw new Error(`Failed to get session: ${res.statusText}`);
  return res.json();
}

export async function selectProfile(
  id: string,
  cvr: string,
): Promise<SessionResponse> {
  const res = await fetch(`${API_URL}/sessions/${id}/select-profile`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ cvr }),
  });
  if (!res.ok) throw new Error(`Failed to select profile: ${res.statusText}`);
  return res.json();
}

export async function runJob(
  sessionId: string,
  modules: string[],
  customerCvrs: string[],
  autoRetry = false,
): Promise<void> {
  const res = await fetch(`${API_URL}/sessions/${sessionId}/run-job`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ modules, customerCvrs, autoRetry }),
  });
  if (!res.ok) throw new Error(`Failed to start job: ${res.statusText}`);
}

export async function retryFailed(sessionId: string): Promise<void> {
  const res = await fetch(`${API_URL}/sessions/${sessionId}/retry-failed`, {
    method: "POST",
  });
  if (!res.ok) throw new Error(`Failed to start retry: ${res.statusText}`);
}

export async function runKundeliste(sessionId: string): Promise<void> {
  const res = await fetch(`${API_URL}/sessions/${sessionId}/kundeliste`, {
    method: "POST",
  });
  if (!res.ok)
    throw new Error(`Failed to start kundeliste job: ${res.statusText}`);
}

export interface RestoreTestResult {
  success: boolean;
  landedUrl: string;
  message: string;
}

export async function testRestoreSession(
  sessionId: string,
): Promise<RestoreTestResult> {
  const res = await fetch(`${API_URL}/sessions/${sessionId}/restore-state`, {
    method: "POST",
  });
  if (!res.ok)
    throw new Error(`Failed to test restore: ${res.statusText}`);
  return res.json();
}

export interface TestCustomer {
  cvr: string;
  navn: string;
}

export const TEST_CUSTOMERS: TestCustomer[] = [
  { cvr: "12345678", navn: "Demo Virksomhed A/S" },
  { cvr: "23456789", navn: "Test Byg & Anlæg ApS" },
  { cvr: "34567890", navn: "Eksempel Handel v/John Doe" },
  { cvr: "45678901", navn: "Sample Consulting IVS" },
  { cvr: "56789012", navn: "Nordic Services ApS" },
];

export interface AvailableModule {
  id: string;
  label: string;
}

export const AVAILABLE_MODULES: AvailableModule[] = [
  { id: "erhvervsskatteoplysninger", label: "Erhvervsskatteoplysninger" },
  { id: "momskvitteringer", label: "Momskvitteringer" },
  { id: "selskabsskat", label: "Selskabsskat Oplysningsskema" },
];
