"use client"

import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { ConfigFieldDescriptor } from "@/lib/modules/types"
import { cn } from "@/lib/utils"

interface ModuleConfigFormProps {
  fields: ConfigFieldDescriptor[]
  values: Record<string, unknown>
  onChange: (key: string, value: unknown) => void
}

export function ModuleConfigForm({ fields, values, onChange }: ModuleConfigFormProps) {
  if (fields.length === 0) return null

  return (
    <div className="space-y-5">
      {fields.map((field) => (
        <div key={field.key} className="space-y-2">
          <Label htmlFor={field.key}>{field.label}</Label>
          {field.description && (
            <p className="text-sm text-muted-foreground">{field.description}</p>
          )}
          <FieldRenderer
            field={field}
            value={values[field.key]}
            onChange={(val) => onChange(field.key, val)}
          />
        </div>
      ))}
    </div>
  )
}

function FieldRenderer({
  field,
  value,
  onChange,
}: {
  field: ConfigFieldDescriptor
  value: unknown
  onChange: (value: unknown) => void
}) {
  switch (field.type) {
    case "number":
      return (
        <Input
          id={field.key}
          type="number"
          min={field.min}
          max={field.max}
          value={Number(value ?? field.defaultValue)}
          onChange={(e) => onChange(Number(e.target.value))}
          className="max-w-[200px]"
        />
      )

    case "select":
      return (
        <Select
          value={String(value ?? field.defaultValue)}
          onValueChange={(v) => onChange(v)}
        >
          <SelectTrigger id={field.key} className="max-w-[300px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {field.options?.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )

    case "multi-select": {
      const rawSelected = (value ?? field.defaultValue) as (string | number)[]
      const selected = rawSelected.map(String)
      const isNumeric = field.options?.every((o) => !isNaN(Number(o.value)))

      return (
        <div className="flex flex-wrap gap-2">
          {field.options?.map((opt) => {
            const isActive = selected.includes(opt.value)
            return (
              <button
                key={opt.value}
                type="button"
                className={cn(
                  "rounded-md border px-3 py-1.5 text-sm font-medium transition-colors",
                  isActive
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-input bg-background hover:bg-accent hover:text-accent-foreground",
                )}
                onClick={() => {
                  const next = isActive
                    ? selected.filter((v) => v !== opt.value)
                    : [...selected, opt.value]
                  if (next.length === 0) return
                  onChange(isNumeric ? next.map(Number) : next)
                }}
              >
                {opt.label}
              </button>
            )
          })}
        </div>
      )
    }

    case "boolean":
      return (
        <Switch
          id={field.key}
          checked={Boolean(value ?? field.defaultValue)}
          onCheckedChange={onChange}
        />
      )

    case "text":
      return (
        <Input
          id={field.key}
          value={String(value ?? field.defaultValue ?? "")}
          onChange={(e) => onChange(e.target.value)}
          className="max-w-[400px]"
        />
      )

    default:
      return null
  }
}
