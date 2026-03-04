import type { FastifyInstance } from "fastify";
import {
  createSession,
  destroySession,
  getSession,
  retryFailedTasks,
  runJob,
  runKundelisteJob,
  selectProfile,
  serializeSession,
  testRestoreSession,
} from "../session/manager.js";

export async function sessionRoutes(app: FastifyInstance) {
  app.post("/sessions", async (_req, reply) => {
    try {
      const session = await createSession();
      return reply.status(201).send(serializeSession(session));
    } catch (err) {
      app.log.error(err, "Failed to create session");
      return reply
        .status(500)
        .send({ error: "Failed to create browser session" });
    }
  });

  app.get<{ Params: { id: string } }>(
    "/sessions/:id",
    async (req, reply) => {
      const session = await getSession(req.params.id);
      if (!session) {
        return reply.status(404).send({ error: "Session not found" });
      }
      return reply.send(serializeSession(session));
    },
  );

  app.delete<{ Params: { id: string } }>(
    "/sessions/:id",
    async (req, reply) => {
      const deleted = await destroySession(req.params.id);
      if (!deleted) {
        return reply.status(404).send({ error: "Session not found" });
      }
      return reply.status(204).send();
    },
  );

  app.post<{
    Params: { id: string };
    Body: { modules: string[]; customerCvrs: string[]; autoRetry?: boolean };
  }>("/sessions/:id/run-job", async (req, reply) => {
    const { modules, customerCvrs, autoRetry } = req.body ?? {};
    if (
      !Array.isArray(modules) ||
      modules.length === 0 ||
      !Array.isArray(customerCvrs) ||
      customerCvrs.length === 0
    ) {
      return reply
        .status(400)
        .send({ error: "modules and customerCvrs arrays are required" });
    }

    try {
      runJob(req.params.id, modules, customerCvrs, autoRetry === true).catch((err) => {
        app.log.error(err, "Job execution error");
      });
      return reply.status(202).send({ message: "Job started" });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to start job";
      app.log.error(err, message);
      return reply.status(400).send({ error: message });
    }
  });

  app.post<{ Params: { id: string } }>(
    "/sessions/:id/retry-failed",
    async (req, reply) => {
      try {
        retryFailedTasks(req.params.id).catch((err) => {
          app.log.error(err, "Retry job execution error");
        });
        return reply.status(202).send({ message: "Retry job started" });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to start retry job";
        app.log.error(err, message);
        return reply.status(400).send({ error: message });
      }
    },
  );

  app.post<{ Params: { id: string } }>(
    "/sessions/:id/kundeliste",
    async (req, reply) => {
      try {
        runKundelisteJob(req.params.id).catch((err) => {
          app.log.error(err, "Kundeliste job execution error");
        });
        return reply.status(202).send({ message: "Kundeliste job started" });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to start kundeliste job";
        app.log.error(err, message);
        return reply.status(400).send({ error: message });
      }
    },
  );

  app.post<{ Params: { id: string } }>(
    "/sessions/:id/restore-state",
    async (req, reply) => {
      try {
        const result = await testRestoreSession(req.params.id);
        return reply.send(result);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to test restore";
        app.log.error(err, message);
        return reply.status(400).send({ error: message });
      }
    },
  );

  app.post<{ Params: { id: string }; Body: { cvr: string } }>(
    "/sessions/:id/select-profile",
    async (req, reply) => {
      const { cvr } = req.body ?? {};
      if (!cvr || typeof cvr !== "string") {
        return reply.status(400).send({ error: "cvr is required" });
      }

      try {
        const session = await selectProfile(req.params.id, cvr);
        return reply.send(serializeSession(session));
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to select profile";
        app.log.error(err, message);
        return reply.status(400).send({ error: message });
      }
    },
  );
}
