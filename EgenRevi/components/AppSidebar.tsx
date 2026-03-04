"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  Users,
  Blocks,
  Play,
  ListChecks,
  Settings,
  Landmark,
  Receipt,
} from "lucide-react"
import { cn } from "@/lib/utils"

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/kunder", label: "Kunder", icon: Users },
  { href: "/moduler", label: "Moduler", icon: Blocks },
  { href: "/moduler/erhvervsskatteoplysninger", label: "Erhvervsskatteoplysninger", icon: Landmark },
  { href: "/moduler/momsindberetning", label: "Momsindberetning", icon: Receipt },
  { href: "/jobs/opret", label: "Opret Job", icon: Play },
  { href: "/jobs", label: "Jobs", icon: ListChecks },
  { href: "/indstillinger", label: "Indstillinger", icon: Settings },
]

export function AppSidebar() {
  const pathname = usePathname()

  return (
    <aside className="flex h-screen w-64 flex-col border-r bg-card">
      <div className="flex h-14 items-center border-b px-4">
        <span className="text-lg font-bold tracking-tight">ReviBot</span>
      </div>
      <nav className="flex-1 space-y-1 p-3">
        {navItems.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          )
        })}
      </nav>
    </aside>
  )
}
