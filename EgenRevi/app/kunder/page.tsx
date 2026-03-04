import { KundeListe } from "@/components/KundeListe"

export default function KunderPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Kunder</h1>
        <p className="text-muted-foreground">
          Administrer kunder synkroniseret fra SKAT TastSelv
        </p>
      </div>
      <KundeListe />
    </div>
  )
}
