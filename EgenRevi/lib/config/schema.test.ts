import { describe, it, expect } from "vitest"
import { appConfigSchema } from "./schema"
import { DEFAULT_CONFIG } from "./defaults"

const validBase = {
  maxConcurrentWorkers: 2,
  headless: true,
  loginMetode: "mitid" as const,
  defaultMaxIterations: 50,
  timeoutMs: 120_000,
  enabledModules: ["momskvitteringer"] as const,
}

describe("appConfigSchema", () => {
  describe("gyldig konfiguration", () => {
    it("accepterer fuld gyldig config", () => {
      const result = appConfigSchema.safeParse(validBase)
      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data.maxConcurrentWorkers).toBe(2)
        expect(result.data.enabledModules).toContain("momskvitteringer")
      }
    })

    it("accepterer loginMetode 'tastselv'", () => {
      const result = appConfigSchema.safeParse({
        ...validBase,
        loginMetode: "tastselv",
      })
      expect(result.success).toBe(true)
    })

    it("accepterer grænseværdier: 1 worker, 10 workers", () => {
      expect(appConfigSchema.safeParse({ ...validBase, maxConcurrentWorkers: 1 }).success).toBe(true)
      expect(appConfigSchema.safeParse({ ...validBase, maxConcurrentWorkers: 10 }).success).toBe(true)
    })

    it("accepterer timeout 5000 og 600000 ms", () => {
      expect(appConfigSchema.safeParse({ ...validBase, timeoutMs: 5000 }).success).toBe(true)
      expect(appConfigSchema.safeParse({ ...validBase, timeoutMs: 600_000 }).success).toBe(true)
    })

    it("accepterer defaultMaxIterations 1 og 1000", () => {
      expect(appConfigSchema.safeParse({ ...validBase, defaultMaxIterations: 1 }).success).toBe(true)
      expect(appConfigSchema.safeParse({ ...validBase, defaultMaxIterations: 1000 }).success).toBe(true)
    })

    it("accepterer ét aktiveret modul (minimum)", () => {
      const result = appConfigSchema.safeParse({
        ...validBase,
        enabledModules: ["e_indkomst"],
      })
      expect(result.success).toBe(true)
    })
  })

  describe("maxConcurrentWorkers", () => {
    it("afviser 0", () => {
      const result = appConfigSchema.safeParse({ ...validBase, maxConcurrentWorkers: 0 })
      expect(result.success).toBe(false)
    })

    it("afviser 11", () => {
      const result = appConfigSchema.safeParse({ ...validBase, maxConcurrentWorkers: 11 })
      expect(result.success).toBe(false)
    })

    it("afviser ikke-heltal", () => {
      const result = appConfigSchema.safeParse({ ...validBase, maxConcurrentWorkers: 2.5 })
      expect(result.success).toBe(false)
    })
  })

  describe("timeoutMs", () => {
    it("afviser under 5000", () => {
      const result = appConfigSchema.safeParse({ ...validBase, timeoutMs: 4999 })
      expect(result.success).toBe(false)
    })

    it("afviser over 600000", () => {
      const result = appConfigSchema.safeParse({ ...validBase, timeoutMs: 600_001 })
      expect(result.success).toBe(false)
    })
  })

  describe("defaultMaxIterations", () => {
    it("afviser 0", () => {
      const result = appConfigSchema.safeParse({ ...validBase, defaultMaxIterations: 0 })
      expect(result.success).toBe(false)
    })

    it("afviser over 1000", () => {
      const result = appConfigSchema.safeParse({ ...validBase, defaultMaxIterations: 1001 })
      expect(result.success).toBe(false)
    })
  })

  describe("loginMetode", () => {
    it("afviser ugyldig login-metode", () => {
      const result = appConfigSchema.safeParse({
        ...validBase,
        // @ts-expect-error test af runtime
        loginMetode: "andet",
      })
      expect(result.success).toBe(false)
    })
  })

  describe("enabledModules", () => {
    it("afviser tom array", () => {
      const result = appConfigSchema.safeParse({
        ...validBase,
        enabledModules: [],
      })
      expect(result.success).toBe(false)
    })

    it("afviser ugyldigt modulnavn", () => {
      const result = appConfigSchema.safeParse({
        ...validBase,
        // @ts-expect-error test af runtime
        enabledModules: ["ukendt_modul"],
      })
      expect(result.success).toBe(false)
    })
  })
})

describe("defaults vs schema", () => {
  it("DEFAULT_CONFIG består appConfigSchema.parse()", () => {
    expect(() => appConfigSchema.parse(DEFAULT_CONFIG)).not.toThrow()
    const parsed = appConfigSchema.parse(DEFAULT_CONFIG)
    expect(parsed.maxConcurrentWorkers).toBe(DEFAULT_CONFIG.maxConcurrentWorkers)
    expect(parsed.enabledModules.length).toBeGreaterThanOrEqual(1)
  })
})
