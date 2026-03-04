import { describe, it, expect } from "vitest"
import { baseModuleConfigSchema } from "./_base"
import {
  erhvervsskatteoplysningerConfigSchema,
  erhvervsskatteoplysningerDefaultConfig,
  erhvervsskatteoplysningerConfigFields,
} from "./erhvervsskatteoplysninger"
import {
  momskvitteringerConfigSchema,
  momskvitteringerDefaultConfig,
  momskvitteringerConfigFields,
} from "./momskvitteringer"
import { getModuleConfigSchema } from "./index"

describe("baseModuleConfigSchema", () => {
  it("accepterer gyldig base config", () => {
    const result = baseModuleConfigSchema.safeParse({ maxIterations: 10 })
    expect(result.success).toBe(true)
  })

  it("afviser maxIterations < 1", () => {
    expect(baseModuleConfigSchema.safeParse({ maxIterations: 0 }).success).toBe(false)
  })

  it("afviser maxIterations > 1000", () => {
    expect(baseModuleConfigSchema.safeParse({ maxIterations: 1001 }).success).toBe(false)
  })
})

describe("erhvervsskatteoplysningerConfigSchema", () => {
  const validConfig = {
    maxIterations: 50,
    indkomstaar: [2025],
    exportFormat: "pdf",
  }

  it("accepterer gyldig config", () => {
    const result = erhvervsskatteoplysningerConfigSchema.safeParse(validConfig)
    expect(result.success).toBe(true)
  })

  it("accepterer flere indkomstaar", () => {
    const result = erhvervsskatteoplysningerConfigSchema.safeParse({
      ...validConfig,
      indkomstaar: [2025, 2024, 2023],
    })
    expect(result.success).toBe(true)
  })

  it("accepterer exportFormat 'screenshot'", () => {
    const result = erhvervsskatteoplysningerConfigSchema.safeParse({
      ...validConfig,
      exportFormat: "screenshot",
    })
    expect(result.success).toBe(true)
  })

  it("afviser tom indkomstaar array", () => {
    const result = erhvervsskatteoplysningerConfigSchema.safeParse({
      ...validConfig,
      indkomstaar: [],
    })
    expect(result.success).toBe(false)
  })

  it("afviser ugyldigt exportFormat", () => {
    const result = erhvervsskatteoplysningerConfigSchema.safeParse({
      ...validConfig,
      exportFormat: "word",
    })
    expect(result.success).toBe(false)
  })

  it("afviser indkomstaar under 2019", () => {
    const result = erhvervsskatteoplysningerConfigSchema.safeParse({
      ...validConfig,
      indkomstaar: [2018],
    })
    expect(result.success).toBe(false)
  })

  it("afviser indkomstaar over 2025", () => {
    const result = erhvervsskatteoplysningerConfigSchema.safeParse({
      ...validConfig,
      indkomstaar: [2026],
    })
    expect(result.success).toBe(false)
  })

  it("defaultConfig bestaar schema", () => {
    const result = erhvervsskatteoplysningerConfigSchema.safeParse(
      erhvervsskatteoplysningerDefaultConfig,
    )
    expect(result.success).toBe(true)
  })

  it("configFields er non-empty", () => {
    expect(erhvervsskatteoplysningerConfigFields.length).toBeGreaterThan(0)
    const keys = erhvervsskatteoplysningerConfigFields.map((f) => f.key)
    expect(keys).toContain("indkomstaar")
    expect(keys).toContain("exportFormat")
  })

  it("indkomstaar field er multi-select med min 7 options", () => {
    const field = erhvervsskatteoplysningerConfigFields.find((f) => f.key === "indkomstaar")
    expect(field?.type).toBe("multi-select")
    expect(field?.options?.length).toBeGreaterThanOrEqual(7)
  })
})

describe("momskvitteringerConfigSchema", () => {
  it("accepterer gyldig config", () => {
    const result = momskvitteringerConfigSchema.safeParse({ maxIterations: 3 })
    expect(result.success).toBe(true)
  })

  it("afviser maxIterations > 100", () => {
    const result = momskvitteringerConfigSchema.safeParse({ maxIterations: 101 })
    expect(result.success).toBe(false)
  })

  it("defaultConfig bestaar schema", () => {
    const result = momskvitteringerConfigSchema.safeParse(momskvitteringerDefaultConfig)
    expect(result.success).toBe(true)
  })

  it("configFields indeholder maxIterations", () => {
    const field = momskvitteringerConfigFields.find((f) => f.key === "maxIterations")
    expect(field).toBeDefined()
    expect(field?.type).toBe("number")
    expect(field?.min).toBe(1)
    expect(field?.max).toBe(100)
  })
})

describe("getModuleConfigSchema", () => {
  it("returnerer specifikt schema for erhvervsskatteoplysninger", () => {
    const schema = getModuleConfigSchema("erhvervsskatteoplysninger")
    const result = schema.safeParse({
      maxIterations: 50,
      indkomstaar: [2025],
      exportFormat: "pdf",
    })
    expect(result.success).toBe(true)
  })

  it("returnerer specifikt schema for momskvitteringer", () => {
    const schema = getModuleConfigSchema("momskvitteringer")
    const result = schema.safeParse({ maxIterations: 5 })
    expect(result.success).toBe(true)
  })

  it("returnerer base schema for ukendt/stub modul", () => {
    const schema = getModuleConfigSchema("e_indkomst")
    const result = schema.safeParse({ maxIterations: 10 })
    expect(result.success).toBe(true)
  })
})
